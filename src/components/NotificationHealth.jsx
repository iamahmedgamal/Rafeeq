// A visible "are notifications working?" card at the top of the profile: shows the real permission
// state, explains how to fix a denied permission, and runs separate tests for prayer alerts, family
// reminders and an instant notification. Every test reports success or the exact reason it failed.
import { useEffect, useState } from 'react'
import { BellRing, CheckCircle2, Pill, Timer, XCircle, Zap } from 'lucide-react'
import { getNotificationPermissionState, requestAllNotificationPermissions, scheduleTestNotification } from '../utils/notificationPrefs'
import { testReminder } from '../utils/reminders'

const isNative = () => !!(typeof window !== 'undefined' && window.Capacitor?.isNativePlatform?.())

async function instantNotification() {
  if (isNative()) {
    const { LocalNotifications } = await import('@capacitor/local-notifications')
    await LocalNotifications.schedule({ notifications: [{ id: 9998, title: 'رفيق', body: 'الإشعار الفوري وصل ✓', schedule: { at: new Date(Date.now() + 1000) } }] })
    return { ok: true, msg: 'اتبعت إشعار فوري. لو مظهرش فوق، اتأكد إن «رفيق» مش مكتوم في إعدادات الموبايل.' }
  }
  if (!('Notification' in window)) return { ok: false, msg: 'المتصفح ده مش بيدعم الإشعارات.' }
  if (Notification.permission !== 'granted') return { ok: false, msg: 'لازم تسمح بالإشعارات الأول.' }
  try {
    const reg = await navigator.serviceWorker?.getRegistration?.()
    if (reg?.showNotification) await reg.showNotification('رفيق', { body: 'الإشعار الفوري وصل ✓', icon: '/icon-192.png', dir: 'rtl', lang: 'ar' })
    else new Notification('رفيق', { body: 'الإشعار الفوري وصل ✓', dir: 'rtl', lang: 'ar' })
    return { ok: true, msg: 'اتبعت إشعار فوري.' }
  } catch (e) { return { ok: false, msg: 'تعذر عرض الإشعار: ' + (e?.message || '') } }
}

export default function NotificationHealth({ compact = false }) {
  const [state, setState] = useState('checking')
  const [busy, setBusy] = useState('')
  const [result, setResult] = useState(null)
  const refresh = () => getNotificationPermissionState().then(setState).catch(() => setState('unknown'))
  useEffect(() => {
    refresh()
    const onFocus = () => refresh()
    window.addEventListener('focus', onFocus)
    document.addEventListener('visibilitychange', onFocus)
    return () => { window.removeEventListener('focus', onFocus); document.removeEventListener('visibilitychange', onFocus) }
  }, [])

  const run = async (key, fn) => {
    setBusy(key); setResult(null)
    try {
      const r = await fn()
      const res = typeof r === 'string' ? { ok: !/مقدرتش|مقفول|تعذر|لازم/.test(r), msg: r } : r
      setResult({ key, ...res })
    } catch (e) { setResult({ key, ok: false, msg: 'فشل الاختبار: ' + (e?.message || 'خطأ غير معروف') }) }
    setBusy(''); refresh()
  }
  const granted = state === 'granted'
  const denied = state === 'denied'
  const label = { granted: 'مفعّلة', denied: 'مقفولة', prompt: 'لسه متطلبتش', 'prompt-with-rationale': 'لسه متطلبتش', default: 'لسه متطلبتش', unsupported: 'غير مدعومة', checking: 'بنتأكد…', unknown: 'غير معروف' }[state] || state

  return (
    <section className="rounded-[20px] border border-line bg-white p-4 dark:border-night-line dark:bg-night-2" aria-label="حالة الإشعارات">
      <div className="flex items-start gap-3">
        <span className={'grid h-10 w-10 shrink-0 place-items-center rounded-xl ' + (granted ? 'bg-mint-wash text-brand dark:bg-brand/20' : 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300')}><BellRing size={19} /></span>
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-bold text-nile dark:text-white">الإشعارات <span className={'ms-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ' + (granted ? 'bg-mint-wash text-brand dark:bg-brand/20' : denied ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300' : 'bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-200')}>{label}</span></p>
          <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">
            {granted ? 'جرّب كل نوع لوحده عشان تتأكد إنه بيوصلك.' : denied ? (isNative() ? 'افتح إعدادات الموبايل > التطبيقات > رفيق > الإشعارات وفعّلها، وارجع هنا.' : 'افتح إعدادات الموقع من علامة القفل جنب الرابط واسمح بالإشعارات.') : 'عشان توصلك مواعيد الصلاة والأدوية وتجديد أوراقك.'}
          </p>
        </div>
      </div>
      {!granted && !denied && state !== 'unsupported' && (
        <button type="button" disabled={busy === 'perm'} onClick={() => run('perm', requestAllNotificationPermissions)} className="mt-3 h-11 w-full rounded-xl bg-brand text-sm font-bold text-white disabled:opacity-60">{busy === 'perm' ? 'جاري الطلب…' : 'اسمح بالإشعارات'}</button>
      )}
      {(granted || compact === false) && state !== 'unsupported' && (
        <div className="mt-3 grid grid-cols-3 gap-2">
          {[['prayer', 'تنبيه صلاة', Timer, scheduleTestNotification], ['family', 'تذكير دوا', Pill, testReminder], ['now', 'إشعار فوري', Zap, instantNotification]].map(([k, l, I, fn]) => (
            <button key={k} type="button" disabled={!!busy || !granted} onClick={() => run(k, fn)} className="flex flex-col items-center gap-1.5 rounded-xl border border-line px-2 py-3 text-xs font-semibold text-nile transition-colors hover:border-brand/40 disabled:opacity-45 dark:border-night-line dark:text-slate-100">
              <I size={18} className="text-brand dark:text-brand-light" />{busy === k ? 'جاري…' : l}
              <span className="text-[10px] font-normal text-slate-400">{k === 'now' ? 'دلوقتي' : 'بعد 5 ثواني'}</span>
            </button>
          ))}
        </div>
      )}
      {result && (
        <p role="status" className={'mt-3 flex items-start gap-2 rounded-xl px-3 py-2.5 text-xs leading-5 ' + (result.ok ? 'bg-mint-wash text-nile dark:bg-brand/15 dark:text-white' : 'bg-rose-50 text-rose-900 dark:bg-rose-950/40 dark:text-rose-200')}>
          {result.ok ? <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-brand" /> : <XCircle size={15} className="mt-0.5 shrink-0" />}{result.msg}
        </p>
      )}
    </section>
  )
}
