// First-open permissions screen: GPS + notifications + a battery-exemption pointer.
// Shows once (rfq_perms_done flag) and can be skipped; every grant stays changeable later
// from the profile. Battery uses a settings deep link only — Play policy forbids the
// direct battery-exemption system dialog.
import { useEffect, useState } from 'react'
import { BatteryCharging, BellRing, CheckCircle2, MapPin } from 'lucide-react'
import { getCurrentCoords, getLocationPermissionState } from '../utils/location'
import { getNotificationPermissionState, requestAllNotificationPermissions } from '../utils/notificationPrefs'
import { getDeviceNotificationInfo, isNativeApp, openAppSettings, openNotificationSettings } from '../utils/nativeSystem'
import { registerNativePushToken } from '../firebase'

function Row({ icon: I, title, note, state, busy, actionLabel, onAction }) {
  const granted = state === 'granted'
  return (
    <li className="flex items-start gap-3 py-3">
      <span className={'grid h-10 w-10 shrink-0 place-items-center rounded-xl ' + (granted ? 'bg-mint-wash text-brand dark:bg-brand/20' : 'bg-slate-100 text-nile dark:bg-night dark:text-slate-200')}><I size={19} /></span>
      <div className="min-w-0 flex-1">
        <p className="text-[14px] font-bold text-nile dark:text-white">{title}</p>
        <p className="mt-0.5 text-xs leading-5 text-slate-500 dark:text-slate-400">{note}</p>
        {!granted && state !== 'checking' && <button type="button" disabled={busy} onClick={onAction} className="mt-2 min-h-10 w-full rounded-xl bg-brand px-4 text-xs font-bold text-white disabled:opacity-60">{busy ? 'جاري…' : actionLabel}</button>}
      </div>
      {granted && <CheckCircle2 size={18} className="mt-2 shrink-0 text-brand" />}
    </li>
  )
}

export default function FirstRunPermissions({ onClose }) {
  const native = isNativeApp()
  const [loc, setLoc] = useState('checking')
  const [notif, setNotif] = useState('checking')
  const [battery, setBattery] = useState('unknown') // 'ok' | 'restricted' | 'unknown' (native only)
  const [busy, setBusy] = useState('')

  useEffect(() => {
    let live = true
    getLocationPermissionState().then(s => { if (live) setLoc(s) }).catch(() => { if (live) setLoc('unknown') })
    getNotificationPermissionState().then(s => { if (live) setNotif(s) }).catch(() => { if (live) setNotif('unknown') })
    if (native) getDeviceNotificationInfo().then(i => { if (live) setBattery(i?.batteryUnrestricted === true ? 'ok' : 'restricted') }).catch(() => {})
    return () => { live = false }
  }, [])

  // Coming back from Android settings: re-read both states so granted rows tick themselves.
  useEffect(() => {
    const onBack = () => {
      if (document.visibilityState === 'hidden') return
      getLocationPermissionState().then(setLoc).catch(() => {})
      getNotificationPermissionState().then(setNotif).catch(() => {})
      if (native) getDeviceNotificationInfo().then(i => setBattery(i?.batteryUnrestricted === true ? 'ok' : 'restricted')).catch(() => {})
    }
    window.addEventListener('focus', onBack)
    document.addEventListener('visibilitychange', onBack)
    return () => { window.removeEventListener('focus', onBack); document.removeEventListener('visibilitychange', onBack) }
  }, [])

  const askLocation = async () => {
    setBusy('loc')
    try {
      // Android shows its dialog only while the permission was never refused; after that, settings is the only way
      if (native && loc === 'denied') { await openAppSettings(); return }
      const res = await getCurrentCoords()
      if (res?.ok) { setLoc('granted'); return }
      setLoc(await getLocationPermissionState().catch(() => 'unknown'))
    } finally { setBusy('') }
  }

  const askNotifications = async () => {
    setBusy('notif')
    try {
      if (native && notif === 'denied') { await openNotificationSettings(); return }
      const r = await requestAllNotificationPermissions()
      if (r?.ok) {
        setNotif('granted')
        // same Android permission covers server pushes: link this device right away
        if (native) registerNativePushToken(false).catch(() => {})
      } else setNotif(r?.state || 'denied')
    } finally { setBusy('') }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/60 p-5" role="dialog" aria-modal="true" aria-label="صلاحيات التطبيق">
      <div className="max-h-[85vh] w-full max-w-sm overflow-y-auto rounded-3xl bg-white p-6 text-right shadow-xl dark:bg-night-2">
        <h3 className="text-lg font-bold text-nile dark:text-white">خلينا نظبط رفيق على موبايلك</h3>
        <p className="mb-2 mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">شوية ظبط سريع عشان الخدمات المهمة تشتغل صح. تقدر تتخطى دلوقتي وترجع لهم في أي وقت من «حسابي».</p>
        <ul className="divide-y divide-line dark:divide-night-line">
          <Row icon={MapPin} title="الموقع (GPS)" note="عشان مواقيت الصلاة والطقس تتظبط على مكانك بالظبط." state={loc} busy={busy === 'loc'} actionLabel={native && loc === 'denied' ? 'افتح الإعدادات' : 'اسمح بالموقع'} onAction={askLocation} />
          <Row icon={BellRing} title="الإشعارات" note="عشان يوصلك تنبيه الأذان وتنبيهاتك المهمة في معادها." state={notif} busy={busy === 'notif'} actionLabel={native && notif === 'denied' ? 'افتح الإعدادات' : 'اسمح بالإشعارات'} onAction={askNotifications} />
          {native && (
            <li className="flex items-start gap-3 py-3">
              <span className={'grid h-10 w-10 shrink-0 place-items-center rounded-xl ' + (battery === 'ok' ? 'bg-mint-wash text-brand dark:bg-brand/20' : 'bg-slate-100 text-nile dark:bg-night dark:text-slate-200')}><BatteryCharging size={19} /></span>
              <div className="min-w-0 flex-1">
                <p className="text-[14px] font-bold text-nile dark:text-white">توفير البطارية</p>
                <p className="mt-0.5 text-xs leading-5 text-slate-500 dark:text-slate-400">{battery === 'ok' ? 'بطارية رفيق من غير قيود — الأذان والتنبيهات هتوصل في معادها.' : 'هيفتحلك إعدادات التطبيق: ادخل على «البطارية» وخلّيها «بدون قيود» عشان الأذان والتنبيهات ما تتأخرش.'}</p>
                {battery !== 'ok' && <button type="button" onClick={() => { Promise.resolve(openAppSettings()).catch(() => {}) }} className="mt-2 min-h-10 w-full rounded-xl bg-slate-100 px-4 text-xs font-bold text-nile dark:bg-night dark:text-slate-100">افتح الإعدادات</button>}
              </div>
              {battery === 'ok' && <CheckCircle2 size={18} className="mt-2 shrink-0 text-brand" />}
            </li>
          )}
        </ul>
        <div className="mt-3 flex items-center justify-between gap-2">
          <button type="button" onClick={onClose} className="text-xs font-semibold text-slate-500">تخطي دلوقتي</button>
          <button type="button" onClick={onClose} className="rounded-xl bg-brand px-5 py-2.5 text-xs font-bold text-white">يلا نبدأ</button>
        </div>
      </div>
    </div>
  )
}
