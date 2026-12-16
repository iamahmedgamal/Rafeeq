// The manifest is the one small document that says which version of each pack is current. It is fetched once per
// launch and never more than once per MANIFEST_TTL_MS, and it lives in localStorage because it is a few hundred
// bytes of hashes rather than data.
//
// It is deliberately NOT the kill-switch. A section the owner withdraws because it is wrong must not wait up to a
// day for the next manifest fetch; that path is liveControlClient.js with its own minutes-long TTL.
export const PACK_CLASSES = Object.freeze(['appContent', 'brandReference', 'cairoBusTariff', 'prayerCard', 'services', 'transitData', 'intercityData'])
// Five minutes, not a day. The owner edits a price in the dashboard and the promise is that the reader sees it
// in minutes; a manifest cached for a day turned that promise into «tomorrow». The endpoint already answers with
// `Cache-Control` for MANIFEST_CACHE_SECONDS = 300 (server/_packs.js), so asking this often costs the database a
// read per edge window, not per device, and the answer is a few hundred bytes of hashes.
export const MANIFEST_TTL_MS = 5 * 60e3
// Past this age the manifest is not just old, it is unusable: a week-old hash can point at a pack the server no
// longer serves, and the app would spend a launch failing to fetch instead of using the copy it has.
export const MANIFEST_MAX_AGE_MS = 7 * 24 * 3600e3
export const MANIFEST_KEY = 'rfq_pack_manifest'

const HASH = /^[a-f0-9]{16,64}$/i
const isIso = value => typeof value === 'string' && Number.isFinite(Date.parse(value))

// Returns the normalized manifest or null. Unknown pack classes are dropped rather than rejected, so a server that
// starts publishing a class this build does not know yet cannot break the manifest for everything else.
export function validateManifest(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  // An empty manifest may carry no publish time at all: the server now says `publishedAt: null` when no index was ever
  // written, and that answer means "nothing is published", which the reader handles by falling through to the bundle.
  const neverPublished = raw.publishedAt === null && raw.packs && typeof raw.packs === 'object' && Object.keys(raw.packs).length === 0
  if (raw.schemaVersion !== 1 || (!isIso(raw.publishedAt) && !neverPublished)) return null
  const source = raw.packs && typeof raw.packs === 'object' && !Array.isArray(raw.packs) ? raw.packs : {}
  const packs = {}
  for (const [name, hash] of Object.entries(source)) {
    if (!PACK_CLASSES.includes(name)) continue
    if (typeof hash !== 'string' || !HASH.test(hash)) continue
    packs[name] = hash.toLowerCase()
  }
  return { schemaVersion: 1, publishedAt: raw.publishedAt, packs }
}

export function manifestFresh(at, now = Date.now()) {
  return Number.isFinite(at) && at > 0 && at <= now + 60000 && now - at < MANIFEST_TTL_MS
}

export function manifestUsable(at, now = Date.now()) {
  return Number.isFinite(at) && at > 0 && at <= now + 60000 && now - at <= MANIFEST_MAX_AGE_MS
}

export function readManifest(storage, now = Date.now()) {
  try {
    const raw = storage?.getItem(MANIFEST_KEY)
    if (!raw) return null
    const stored = JSON.parse(raw)
    const manifest = validateManifest(stored?.manifest)
    const at = Number(stored?.at)
    if (!manifest || !Number.isFinite(at) || !manifestUsable(at, now)) return null
    return { manifest, at, fresh: manifestFresh(at, now) }
  } catch { return null }
}

export function writeManifest(storage, manifest, now = Date.now()) {
  const clean = validateManifest(manifest)
  if (!clean) return false
  try { storage?.setItem(MANIFEST_KEY, JSON.stringify({ at: now, manifest: clean })); return true } catch { return false }
}

export function clearManifest(storage) {
  try { storage?.removeItem(MANIFEST_KEY) } catch {}
}
