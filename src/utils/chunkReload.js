// A tab that stayed open across a deploy asks for a hashed chunk that no longer exists.
// Reload once to pick up the new build; never loop.
const KEY = 'rf_chunk_reload_at'
const WINDOW_MS = 60000
const PATTERN = /dynamically imported module|importing a module script failed|error loading dynamically imported|failed to fetch dynamically|ChunkLoadError|Unable to preload CSS/i

export const isChunkLoadError = error => PATTERN.test(String(error?.message || error || ''))

// A dynamic import that resolves to undefined instead of rejecting surfaces as React's lazy
// initializer reading `.default` off it. Same class as a missing chunk: this document's module graph
// no longer matches the deploy, and once one chunk fails every section that imports it fails too,
// because the failure is cached for the life of the document.
const INTEROP = /reading 'default'/
export const isStaleModuleError = error => isChunkLoadError(error) || INTEROP.test(String(error?.message || error || ''))

// A fresh document is the only real re-attempt: React.lazy keeps the rejected promise inside its
// payload, so re-rendering the boundary can never run the import again. The query makes the reload
// bypass any cached shell for the same address.
export function hardReload(now = Date.now(), location) {
  const loc = location || globalThis.location
  if (!loc) return false
  try {
    const url = new URL(loc.href)
    url.searchParams.set('rfv', String(now))
    loc.replace(url.toString())
    return true
  } catch {
    try { loc.reload() } catch { /* nothing else to try */ }
    return true
  }
}

export function reloadForNewBuild(now = Date.now(), storage, reload) {
  try {
    const store = storage || globalThis.sessionStorage
    const last = Number(store?.getItem(KEY) || 0)
    if (last && now - last < WINDOW_MS) return false
    store?.setItem(KEY, String(now))
  } catch { /* storage blocked: reload only once per page load below */ }
  const doReload = reload || (() => globalThis.location?.reload())
  doReload()
  return true
}

export function installChunkReload() {
  if (typeof window === 'undefined') return
  window.addEventListener('vite:preloadError', event => {
    event.preventDefault()
    reloadForNewBuild()
  })
  window.addEventListener('unhandledrejection', event => {
    if (isStaleModuleError(event.reason)) { event.preventDefault(); reloadForNewBuild() }
  })
  // A module that resolved to undefined throws instead of rejecting, so the same one-time reload
  // watches for it here as well. The 60s guard in reloadForNewBuild keeps it to one reload.
  window.addEventListener('error', event => {
    if (isStaleModuleError(event?.error || event?.message)) reloadForNewBuild()
  })
}
