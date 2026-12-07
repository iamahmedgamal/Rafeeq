// Which kind of connection the phone is on. The offline mushaf download asks one question:
// is this Wi-Fi? `navigator.connection.type` is the only API that answers it, with 'wifi'.
// Everything else is a different fact: `effectiveType` is a throughput class and reads '4g'
// on Wi-Fi too, `navigator.onLine` only says an interface is up, and `saveData` is the
// person's preference rather than a link type. Chrome on Android and the Android WebView
// report the type; iOS Safari and Firefox do not implement the interface at all.
export const WIFI = 'wifi'

export function readConnection(nav) {
  const n = nav === undefined ? (typeof navigator !== 'undefined' ? navigator : null) : nav
  const conn = n && typeof n === 'object' && n.connection && typeof n.connection === 'object' ? n.connection : null
  const type = conn && typeof conn.type === 'string' ? conn.type : ''
  return {
    type,
    // Some browsers expose the interface and never fill in the link type. That is not Wi-Fi.
    reported: type !== '',
    // 'unknown' is a reported value that still says nothing about the link, so it counts as
    // cannot tell: iOS Safari and Firefox report nothing at all, and a WebView that cannot reach
    // the platform answers 'unknown'.
    tells: type !== '' && type !== 'unknown',
    wifi: type === WIFI,
    online: !n || n.onLine !== false
  }
}

export const isOnWifi = nav => readConnection(nav).wifi
// False when the device cannot say what kind of connection it is on, which is the case the
// download screen has to explain instead of looking broken.
export const canTellLinkType = nav => readConnection(nav).tells

// Fires on every change the platform reports: connection.onchange plus the window
// online/offline pair. Returns an unsubscribe function.
export function subscribeConnection(cb, nav, win) {
  if (typeof cb !== 'function') return () => {}
  const n = nav === undefined ? (typeof navigator !== 'undefined' ? navigator : null) : nav
  const w = win === undefined ? (typeof window !== 'undefined' ? window : null) : win
  const conn = n && n.connection ? n.connection : null
  const fire = () => {
    try {
      cb(readConnection(n))
    } catch {}
  }
  const offs = []
  if (conn && typeof conn.addEventListener === 'function') {
    conn.addEventListener('change', fire)
    offs.push(() => conn.removeEventListener('change', fire))
  }
  if (w && typeof w.addEventListener === 'function') {
    w.addEventListener('online', fire)
    w.addEventListener('offline', fire)
    offs.push(() => {
      w.removeEventListener('online', fire)
      w.removeEventListener('offline', fire)
    })
  }
  return () => {
    for (const off of offs) {
      try {
        off()
      } catch {}
    }
  }
}
