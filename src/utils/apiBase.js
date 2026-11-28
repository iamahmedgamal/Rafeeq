import { Capacitor } from '@capacitor/core'

export const PROD_API_ORIGIN = 'https://rafeeq-eg.vercel.app'
// Public site host printed on export cards and footers; derived so the domain cutover flips one constant.
export const SITE_HOST = new URL(PROD_API_ORIGIN).hostname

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
