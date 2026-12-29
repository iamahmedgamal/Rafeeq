// The manifest is the one small document that says which version of each pack is current. It is fetched once per
// launch and never more than once per MANIFEST_TTL_MS, and it lives in localStorage because it is a few hundred
// bytes of hashes rather than data.
//
// It is deliberately NOT the kill-switch. A section the owner withdraws because it is wrong must not wait up to a
// day for the next manifest fetch; that path is liveControlClient.js with its own minutes-long TTL.
// `productVerdicts` was added to the server's publish list on 21 Dec 2026 and never to this one, so the publisher wrote
// a version the reader could not ask for: handlePack rejects a name that is not a class, and the manifest is rendered
// from the classes. The verdicts were published, priced and never fetched (29 Dec 2026).
export const PACK_CLASSES = Object.freeze(['appContent', 'brandReference', 'cairoBusTariff', 'cardTemplates', 'prayerCard', 'productVerdicts', 'profileAssets', 'customAvatars', 'services', 'transitData', 'intercityData'])
// The packs the native app installs: DataPacks.kt `DOCUMENT_PACK_IDS` (seven on 29 Dec 2026). Written down here so the
// two lists can be compared instead of drifting: a name the app installs that this side never publishes is a pack that
// never arrives, and a name this side publishes that the app never installs is work nobody receives. `published: false`
// is not a pass - it is a named gap with a reason, and the test insists the reason is there.
export const APP_DOCUMENT_PACKS = Object.freeze([
  { id: 'prayerCard', published: true },
  { id: 'cardTemplates', published: true },
  { id: 'services', published: true },
  { id: 'transitData', published: true },
  { id: 'appContent', published: true },
  { id: 'productVerdicts', published: true },
  {
    id: 'officesData',
    published: false,
    reason: 'the app installs it and the web has no source for it: no class, no settings document and no catalogue file (29 Dec 2026)',
  },
])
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
  if (raw.schemaVersion !== 1 || !isIso(raw.publishedAt)) return null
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
