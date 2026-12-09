import { isPanelHost } from './panelHosts.js'
import { Capacitor } from '@capacitor/core'
import { SITE_ORIGIN, SITE_HOST as PUBLIC_SITE_HOST } from '../site/siteOrigin.js'

// The app calls the API on the canonical site origin: Pages Functions on pages.dev.
export const PROD_API_ORIGIN = SITE_ORIGIN
// Public site host printed on export cards and footers; follows the canonical site.
export const SITE_HOST = PUBLIC_SITE_HOST

// The origin the API lives on, as a prefix: '' when this page is already served from the site that owns the API,
// PROD_API_ORIGIN when it is not. Callers that build their own URLs take this instead of copying the rules: the
// pack manifest used to be requested relative to whatever host served the page, so on the dashboard project it
// went to the dashboard's own domain and came back 503 while every apiUrl call reached the site and returned 200.
export function apiOrigin() {
  try {
    if (Capacitor.isNativePlatform()) return PROD_API_ORIGIN
    if (typeof window !== 'undefined' && window.location) {
      const { protocol, hostname, port } = window.location
      // The dashboard project (no API secrets of its own) calls the main site's API.
      if (isPanelHost(hostname)) return PROD_API_ORIGIN
      if (protocol === 'capacitor:' || protocol === 'file:' || (hostname === 'localhost' && !port)) {
        return PROD_API_ORIGIN
      }
    }
  } catch {}
  return ''
}

export function apiUrl(path) {
  if (!path || /^https?:\/\//i.test(path)) return path
  const cleanPath = path.startsWith('/') ? path : `/${path}`
  return `${apiOrigin()}${cleanPath}`
}
