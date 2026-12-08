// Whether the page is on screen, kept free of React so it can be tested in node.
// A hidden page has no reader: a listener attached to it pays for every change and shows the result to nobody.
export function isVisible(doc) {
  try { return !doc || doc.visibilityState !== 'hidden' } catch { return true }
}

// Calls onChange whenever the page may have become visible or hidden again. Returns the detach function.
export function watchVisibility(doc, onChange) {
  const stops = []
  const add = (target, type) => {
    try {
      if (!target || typeof target.addEventListener !== 'function') return
      target.addEventListener(type, onChange)
      stops.push(() => { try { target.removeEventListener(type, onChange) } catch {} })
    } catch {}
  }
  add(doc, 'visibilitychange')
  let win = null
  try { win = doc && doc.defaultView } catch {}
  add(win, 'focus')
  add(win, 'pageshow')
  return () => { stops.forEach(stop => { try { stop() } catch {} }) }
}
