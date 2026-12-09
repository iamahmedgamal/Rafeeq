import { SITE_HOST } from '../site/siteOrigin.js'

// What every new event row says about itself: which environment wrote it, on what platform, and from which browser.
// Rows written before this shipped carry only p, ts and u, and the readers keep accepting both shapes - a read that
// rejected the old shape would empty the timeline on the day this deployed.

// Only the canonical site host is production. A preview deploy, a localhost run and an emulator are all test traffic,
// which is the distinction that was missing when a click count was read as app activity.
export const eventEnv = (hostname, siteHost = SITE_HOST) => {
  const host = typeof hostname === 'string' ? hostname.toLowerCase() : ''
  if (!host) return 'test'
  if (siteHost && host === String(siteHost).toLowerCase()) return 'prod'
  if (host === 'localhost' || host === '127.0.0.1' || host.endsWith('.local')) return 'test'
  return 'test'
}

export const eventPlatform = ({ native, userAgent } = {}) => {
  if (native) return /android/i.test(String(userAgent || '')) ? 'android' : 'ios'
  return 'web'
}

// A random id kept in this browser, not a fingerprint: nothing about the device is read, and clearing storage
// issues a new one. Two clicks from one browser are one device; two devices are two.
const ID_KEY = 'rfq_device_id'
export const deviceIdFor = storage => {
  try {
    const existing = storage?.getItem(ID_KEY)
    if (typeof existing === 'string' && /^[a-z0-9-]{16,64}$/.test(existing)) return existing
    const fresh = (globalThis.crypto?.randomUUID?.() || `d-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`).toLowerCase()
    storage?.setItem(ID_KEY, fresh)
    // No storage means no stable id. An id that changes every write would count one browser as many devices.
    return storage?.getItem(ID_KEY) === fresh ? fresh : ''
  } catch {
    return ''
  }
}

export function eventMeta({ storage, hostname, native = false, userAgent = '' } = {}) {
  const resolvedHost = hostname ?? (typeof globalThis.location !== 'undefined' ? globalThis.location.hostname : '')
  return {
    // The native app runs in a WebView, whose host is not the site, so it is production by being the app itself.
    env: native ? 'prod' : eventEnv(resolvedHost),
    platform: eventPlatform({ native, userAgent }),
    deviceId: deviceIdFor(storage),
  }
}

// One row per account per event. The id is fixed by the event, so a second write of the same event lands on the
// same document instead of appending a row: firestore.rules accepts no other id, and the dashboard's installs number
// stays a number of accounts rather than a number of writes.
export const eventDocId = (uid, p) => {
  if (!uid) return ''
  if (p === 'install') return `${uid}_install`
  const version = typeof p === 'string' && p.startsWith('landing_download:') ? p.slice('landing_download:'.length) : ''
  return version ? `${uid}_dl_${version}` : ''
}

// One download click per browser per version, kept across sessions. A person clicking twice is one intent to
// download; counting it twice is how a click count starts looking like a crowd.
const clickKey = version => `rfq_dl_once_${version}`
// A click mark is only honest once the server has the row. When the write never landed the mark is released, so the
// person's next click tries again instead of the count being lost for good.
export const forgetDownloadClick = (storage, version) => {
  try {
    storage?.removeItem(clickKey(version))
  } catch {}
}
export const downloadOnce = (storage, version) => {
  try {
    const key = clickKey(version)
    if (storage?.getItem(key)) return false
    storage?.setItem(key, '1')
    return true
  } catch {
    return true
  }
}
