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
  return getNativeOrWebPosition(pos => onSuccess({ lat: pos.coords.latitude, lng: pos.coords.longitude }), err => onError(err?.message || ''));
}
