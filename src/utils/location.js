import { isNative } from './reminders'

// The sentence the app says when location is refused, in one place: the setup row and the prayer card
// both show it, and neither invents its own wording.
export const LOCATION_DENIED_HINT = 'اسمح للتطبيق بصلاحية الموقع (GPS) من الإعدادات لتحديد أقرب مكان ليك.'

// The same announcement the notification permission uses: whoever changes the answer says so, and the
// screens that show a line about it re-read it instead of trusting what they saw at mount.
const LOCATION_PERMISSION_EVENT = 'rfq:location-permission'
export function announceLocationPermission() { try { window.dispatchEvent(new Event(LOCATION_PERMISSION_EVENT)) } catch {} }
export function onLocationPermission(fn) {
  if (typeof window === 'undefined') return () => {}
  window.addEventListener(LOCATION_PERMISSION_EVENT, fn)
  return () => window.removeEventListener(LOCATION_PERMISSION_EVENT, fn)
}

// Requests native Android/iOS GPS permission via Capacitor Geolocation when running as APK,
// falling back to browser navigator.geolocation on web.
export async function getCurrentCoords() {
  if (isNative()) {
    try {
      const { Geolocation } = await import('@capacitor/geolocation')
      const perm = await Geolocation.checkPermissions()
      if (perm.location !== 'granted' && perm.coarseLocation !== 'granted') {
        const req = await Geolocation.requestPermissions()
        if (req.location !== 'granted' && req.coarseLocation !== 'granted') {
          return { ok: false, error: LOCATION_DENIED_HINT }
        }
      }
      const pos = await Geolocation.getCurrentPosition({ enableHighAccuracy: true, timeout: 10000 })
      return { ok: true, lat: pos.coords.latitude, lng: pos.coords.longitude }
    } catch {
      // A refused permission and a phone whose location is switched off fail the same way here, and they
      // are two different problems with two different fixes: one lives in the app's settings, the other in
      // the device's. Read the permission again before naming the cause, instead of sending someone to
      // check a GPS that is already on (Ahmed, 9 Dec: «بيبعت الواحد يدوّر في حاجة شغالة»).
      const state = await getLocationPermissionState().catch(() => 'unknown')
      if (state === 'denied') return { ok: false, error: LOCATION_DENIED_HINT }
      // Never asked, or the read itself failed: say which one it is instead of guessing at the GPS.
      if (state === 'prompt') return { ok: false, error: 'لسه محتاجين إذن الموقع. اضغط «اسمح بالموقع» وجرّب تاني.' }
      return { ok: false, error: 'تعذر تحديد موقعك. لو إذن الموقع مرفوض، فعّله من الإعدادات؛ ولو الإذن متاح، اتأكد إن الـ GPS شغال.' }
    }
  }
  if (typeof navigator !== 'undefined' && 'geolocation' in navigator) {
    return new Promise(resolve => {
      navigator.geolocation.getCurrentPosition(
        p => resolve({ ok: true, lat: p.coords.latitude, lng: p.coords.longitude }),
        () => resolve({ ok: false, error: 'تعذر تحديد موقعك. فعّل الـ GPS واسمح للمتصفح بالموقع.' }),
        { enableHighAccuracy: true, timeout: 8000 }
      )
    })
  }
  return { ok: false, error: 'جهازك لا يدعم تحديد الموقع حالياً.' }
}

export function getUserCoordinates(onSuccess, onError) {
  return getCurrentCoords().then(res => {
    if (res.ok) onSuccess({ lat: res.lat, lng: res.lng })
    else onError(res.error || '')
  })
}

// Current location-permission state without prompting: 'granted' | 'denied' | 'prompt' | 'unknown'.
// 'denied' means Android will not show its dialog again — callers deep-link to app settings instead.
export async function getLocationPermissionState() {
  try {
    if (isNative()) {
      const { Geolocation } = await import('@capacitor/geolocation')
      const p = await Geolocation.checkPermissions()
      if (p.location === 'granted' || p.coarseLocation === 'granted') return 'granted'
      if (p.location === 'denied' && p.coarseLocation === 'denied') return 'denied'
      return 'prompt'
    }
    if (typeof navigator !== 'undefined' && navigator.permissions?.query) {
      const s = await navigator.permissions.query({ name: 'geolocation' })
      return s.state === 'granted' ? 'granted' : s.state === 'denied' ? 'denied' : 'prompt'
    }
  } catch {}
  return 'unknown'
}

// Location only when the person already allowed it — never pops a permission dialog.
// Used for background conveniences (home weather, prayer times) at app start.
export async function getCoordsIfAllowed() {
  try {
    if (isNative()) {
      const { Geolocation } = await import('@capacitor/geolocation')
      const perm = await Geolocation.checkPermissions()
      if (perm.location !== 'granted' && perm.coarseLocation !== 'granted') return { ok: false, error: 'not_granted' }
      const pos = await Geolocation.getCurrentPosition({ enableHighAccuracy: false, timeout: 8000, maximumAge: 15 * 60 * 1000 })
      return { ok: true, lat: pos.coords.latitude, lng: pos.coords.longitude }
    }
    if (typeof navigator === 'undefined' || !navigator.permissions || !('geolocation' in navigator)) return { ok: false, error: 'not_granted' }
    const st = await navigator.permissions.query({ name: 'geolocation' })
    if (st.state !== 'granted') return { ok: false, error: 'not_granted' }
    return await getCurrentCoords()
  } catch {
    return { ok: false, error: 'unavailable' }
  }
}
