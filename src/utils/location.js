import { isNative } from './reminders'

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
          return { ok: false, error: 'اسمح للتطبيق بصلاحية الموقع (GPS) من الإعدادات لتحديد أقرب مكان ليك.' }
        }
      }
      const pos = await Geolocation.getCurrentPosition({ enableHighAccuracy: true, timeout: 10000 })
      return { ok: true, lat: pos.coords.latitude, lng: pos.coords.longitude }
    } catch {
      return { ok: false, error: 'تعذر تحديد موقعك. تأكد من تشغيل الـ GPS على الموبايل.' }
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
