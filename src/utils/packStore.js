// Versioned data packs live in Cache Storage, not localStorage. Two reasons: the reference collections and the
// published documents are larger than the 900 KB budget refCache keeps for itself (refCache.js MAX_BYTES), and
// Cache Storage is the store this app already uses on real devices for the mushaf pages (mushafCache.js), so its
// failure modes are ones the app has already been through rather than new ones.
//
// Two rules make it safe to keep packs beside the vault, which shares the origin's storage allowance:
//  - a pack over PACK_LARGE_BYTES is only written when navigator.storage.estimate() says there is room for it plus
//    PACK_RESERVE_BYTES. A pack must never be able to cost a user a vault document later.
//  - every failure is returned, never thrown and never silent. A pack that cannot be stored is still served from
//    memory for this session and the caller can show that it is not stored.
export const PACK_CACHE_NAME = 'rafeeq-packs-v1'
export const PACK_LARGE_BYTES = 2 * 1024 * 1024
export const PACK_MAX_BYTES = 12 * 1024 * 1024
export const PACK_RESERVE_BYTES = 8 * 1024 * 1024

const PACK_PATH = '/__packs/'
export const packCacheKey = (name, version) => `${PACK_PATH}${name}/${version}.json`

export function packBytes(text) {
  if (typeof text !== 'string') return 0
  try { return new TextEncoder().encode(text).length } catch { return text.length }
}

function cacheStorage(ref) {
  try { return ref || (typeof caches === 'undefined' ? null : caches) } catch { return null }
}

async function measureQuota(estimate) {
  try {
    const value = typeof estimate === 'function' ? estimate() : estimate
    return value && typeof value.then === 'function' ? await value : value
  } catch { return null }
}

export async function readPack(name, version, { cachesRef } = {}) {
  const store = cacheStorage(cachesRef)
  if (!store || !name || !version) return { ok: false, reason: 'no-storage' }
  try {
    const cache = await store.open(PACK_CACHE_NAME)
    const hit = await cache.match(packCacheKey(name, version))
    if (!hit || hit.ok === false) return { ok: false, reason: 'missing' }
    const text = await hit.text()
    const value = JSON.parse(text)
    if (!value || typeof value !== 'object' || Array.isArray(value)) return { ok: false, reason: 'corrupt' }
    return { ok: true, text, value }
  } catch { return { ok: false, reason: 'corrupt' } }
}

export async function listPackVersions(name, { cachesRef } = {}) {
  const store = cacheStorage(cachesRef)
  if (!store || !name) return []
  try {
    const cache = await store.open(PACK_CACHE_NAME)
    const keys = await cache.keys()
    const prefix = `${PACK_PATH}${name}/`
    return keys
      .map(key => String(key?.url || key))
      .map(url => { const at = url.indexOf(prefix); return at < 0 ? '' : url.slice(at + prefix.length) })
      .filter(rest => rest.endsWith('.json'))
      .map(rest => rest.slice(0, -'.json'.length))
      .filter(Boolean)
  } catch { return [] }
}

export async function writePack(name, version, text, { cachesRef, estimate, reserveBytes = PACK_RESERVE_BYTES, maxBytes = PACK_MAX_BYTES } = {}) {
  const store = cacheStorage(cachesRef)
  if (!store || !name || !version) return { ok: false, reason: 'no-storage' }
  const bytes = packBytes(text)
  if (!bytes) return { ok: false, reason: 'empty' }
  if (bytes > maxBytes) return { ok: false, reason: 'too-large', bytes }
  if (bytes > PACK_LARGE_BYTES) {
    const room = await measureQuota(estimate || (() => { try { return globalThis.navigator?.storage?.estimate?.() } catch { return null } }))
    const quota = Number(room?.quota)
    const usage = Number(room?.usage)
    // No measurement means no proof there is room, and the reserve is not negotiable, so a large pack is not stored.
    if (!Number.isFinite(quota) || !Number.isFinite(usage)) return { ok: false, reason: 'quota-unknown', bytes }
    if (quota - usage - bytes < reserveBytes) return { ok: false, reason: 'quota', bytes }
  }
  try {
    const cache = await store.open(PACK_CACHE_NAME)
    await cache.put(packCacheKey(name, version), new Response(text, { status: 200, headers: { 'Content-Type': 'application/json; charset=utf-8' } }))
    return { ok: true, bytes }
  } catch (error) {
    const code = String(error?.name || '')
    const quota = code === 'QuotaExceededError' || /quota/i.test(String(error?.message || ''))
    return { ok: false, reason: quota ? 'quota' : 'failed', bytes }
  }
}

export async function deletePack(name, version, { cachesRef } = {}) {
  const store = cacheStorage(cachesRef)
  if (!store || !name || !version) return false
  try {
    const cache = await store.open(PACK_CACHE_NAME)
    await cache.delete(packCacheKey(name, version))
    return true
  } catch { return false }
}

// Keeps the versions named in `keep` and removes the rest for that class. Called after a successful write so the
// cache holds the current pack and, when it was reachable, the previous one that last-good may fall back to.
export async function prunePacks(name, keep = [], { cachesRef } = {}) {
  const store = cacheStorage(cachesRef)
  if (!store || !name) return { deleted: 0 }
  const keepSet = new Set((Array.isArray(keep) ? keep : [keep]).filter(Boolean))
  let deleted = 0
  for (const version of await listPackVersions(name, { cachesRef: store })) {
    if (keepSet.has(version)) continue
    if (await deletePack(name, version, { cachesRef: store })) deleted++
  }
  return { deleted }
}

export async function clearPacks({ cachesRef } = {}) {
  const store = cacheStorage(cachesRef)
  if (!store) return false
  try { return await store.delete(PACK_CACHE_NAME) } catch { return false }
}
