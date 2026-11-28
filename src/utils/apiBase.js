import { Capacitor } from '@capacitor/core'
import { SITE_HOST as PUBLIC_SITE_HOST } from '../site/siteOrigin.js'

// The API still runs on the Vercel deployment. The Pages Functions build answers every
// other /api route the same way, but /api/account?action=android_release returns 503
// there (the unauthenticated GitHub release lookup fails from Cloudflare), so the API
// origin stays on Vercel until that route answers 200 on Pages; then it becomes
// SITE_ORIGIN.
export const PROD_API_ORIGIN = 'https://rafeeq-eg.vercel.app'
// Public site host printed on export cards and footers; follows the canonical site.
export const SITE_HOST = PUBLIC_SITE_HOST

export function apiUrl(path) {
  if (!path || /^https?:\/\//i.test(path)) return path
  const cleanPath = path.startsWith('/') ? path : `/${path}`
  try {
    if (Capacitor.isNativePlatform()) return `${PROD_API_ORIGIN}${cleanPath}`
    if (typeof window !== 'undefined' && window.location) {
      const { protocol, hostname, port } = window.location
      if (protocol === 'capacitor:' || protocol === 'file:' || (hostname === 'localhost' && !port)) {
        return `${PROD_API_ORIGIN}${cleanPath}`
      }
    }
  } catch {}
  return cleanPath
}
