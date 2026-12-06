// One decision, used by the published-config hook: does an incoming document replace the copy already on the
// device, or does the device keep what it has?
//
// A normalizer may publish a `refused(raw)` predicate. When it says true, the document arrived but nothing usable
// survived validation. That is not the same as the owner publishing an empty document: storing it would blank live
// content until the next TTL, with nothing on screen to show why, and the empty result would then satisfy the
// freshness check and keep the blank copy for hours. A normalizer without the predicate always replaces, so every
// other kind keeps the behaviour it has today.
export function keepStoredPublication(normalize, raw) {
  const refused = normalize?.refused
  return typeof refused === 'function' && refused(raw) === true
}

// A refused document is retried at most once per RETRY_MS per kind. Without this, a document that stays damaged
// costs one read per launch per install for as long as it stays published, and read cost is the thing the free
// tier cannot absorb. Fifteen minutes is the same window refCache uses after a failed read (REF_BACKOFF_MS), so
// there is one number in the codebase rather than two; a test holds the two together.
export const RETRY_MS = 15 * 60 * 1000
export const refusedKey = kind => 'rfq_config_refused_' + kind

const storageOf = storage => {
  try { return storage || (typeof localStorage === 'undefined' ? null : localStorage) } catch { return null }
}

export function refusedRecently(kind, now = Date.now(), storage) {
  try {
    const at = Number(storageOf(storage)?.getItem(refusedKey(kind)))
    return at > 0 && at <= now + 60000 && now - at < RETRY_MS
  } catch { return false }
}

export function markRefused(kind, now = Date.now(), storage) {
  try { storageOf(storage)?.setItem(refusedKey(kind), String(now)) } catch {}
}

export function clearRefused(kind, storage) {
  try { storageOf(storage)?.removeItem(refusedKey(kind)) } catch {}
}
