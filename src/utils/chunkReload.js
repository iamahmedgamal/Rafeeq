// A tab that stayed open across a deploy asks for a hashed chunk that no longer exists.
// Reload once to pick up the new build; never loop.
const KEY = 'rf_chunk_reload_at'
const WINDOW_MS = 60000
const PATTERN = /dynamically imported module|importing a module script failed|error loading dynamically imported|failed to fetch dynamically|ChunkLoadError|Unable to preload CSS/i

export const isChunkLoadError = error => PATTERN.test(String(error?.message || error || ''))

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
    if (isChunkLoadError(event.reason)) { event.preventDefault(); reloadForNewBuild() }
  })
}
