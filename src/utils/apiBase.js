import { isPanelHost } from './panelHosts.js'
import { Capacitor } from '@capacitor/core'
import { SITE_ORIGIN, SITE_HOST as PUBLIC_SITE_HOST } from '../site/siteOrigin.js'

// The app calls the API on the canonical site origin: Pages Functions on pages.dev.
export const PROD_API_ORIGIN = SITE_ORIGIN
// Public site host printed on export cards and footers; follows the canonical site.
export const SITE_HOST = PUBLIC_SITE_HOST

export function apiUrl(path) {
  if (!path || /^https?:\/\//i.test(path)) return path
  const cleanPath = path.startsWith('/') ? path : `/${path}`
  try {
    if (Capacitor.isNativePlatform()) return `${PROD_API_ORIGIN}${cleanPath}`
    if (typeof window !== 'undefined' && window.location) {
      const { protocol, hostname, port } = window.location
      // The dashboard project (no API secrets of its own) calls the main site's API.
      if (isPanelHost(hostname)) return `${PROD_API_ORIGIN}${cleanPath}`
      if (protocol === 'capacitor:' || protocol === 'file:' || (hostname === 'localhost' && !port)) {
        return `${PROD_API_ORIGIN}${cleanPath}`
      }
    }
  } catch {}
  return cleanPath
}
