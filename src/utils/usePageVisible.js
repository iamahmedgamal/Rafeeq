import { useEffect, useState } from 'react'
import { isVisible, watchVisibility } from './pageVisibility.js'

// True while the page is on screen. Screens that hold a Firestore listener attach it only while this is true and
// keep the rows they last showed while it is false, so an app left open in the background reads nothing.
export function usePageVisible() {
  const [visible, setVisible] = useState(() => isVisible(typeof document === 'undefined' ? null : document))
  useEffect(() => {
    if (typeof document === 'undefined') return undefined
    const sync = () => setVisible(isVisible(document))
    sync()
    const stopDocument = watchVisibility(document, sync)
    // The Android WebView can keep reporting a visible document while the app itself is in the background, so the
    // native app state can only lower the answer: it never raises visibility above what the document reports.
    let alive = true
    let appHandle = null
    import('@capacitor/app')
      .then(({ App }) => App.addListener('appStateChange', ({ isActive }) => { if (isActive) sync(); else setVisible(false) }))
      .then(handle => { if (alive) appHandle = handle; else { try { handle?.remove?.() } catch {} } })
      .catch(() => {})
    return () => {
      alive = false
      stopDocument()
      try { appHandle?.remove?.() } catch {}
    }
  }, [])
  return visible
}
