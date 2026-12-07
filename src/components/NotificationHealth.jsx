import { ANDROID_NOTIFICATION_BRAND } from '../utils/notificationBrand'
// "Are notifications working?" card at the top of the profile. It checks every link in the chain on
// Android (permission, exact alarms, battery restrictions, blocked channels), offers a one-tap fix
// for each broken link, and runs three separate tests. Every test reports success or the exact reason.
import { useEffect, useState } from 'react'
import { AlarmClock, BatteryCharging, BellRing, CheckCircle2, ChevronDown, Pill, Settings2, Timer, XCircle, Zap } from 'lucide-react'
import { getNotificationPermissionState, requestAllNotificationPermissions, scheduleTestNotification } from '../utils/notificationPrefs'
import { testReminder } from '../utils/reminders'
import { getDeviceNotificationInfo, isAggressiveOem, isNativeApp, openAppSettings, openExactAlarmSettings, openNotificationSettings, showNativeNow } from '../utils/nativeSystem'
import { APP_BUILD, APP_VERSION } from '../utils/updater'
import { HEALTH_FEATURES } from '../utils/features'
import { registerNativePushToken } from '../firebase'

async function instantNotification() {
  if (isNativeApp()) {
    // the native plugin posts straight to the tray; the Capacitor path is the fallback for older APKs
    if (await showNativeNow('رفيق', 'الإشعار الفوري وصل ✓')) return { ok: true, msg: 'اتبعت إشعار فوري. لو مظهرش فوق، «رفيق» مكتوم من إعدادات الموبايل.' }
    try {
      const { LocalNotifications } = await import('@capacitor/local-notifications')
      // no `schedule` → Android shows it immediately, without going through AlarmManager
      await LocalNotifications.schedule({ notifications: [{ ...ANDROID_NOTIFICATION_BRAND, id: 9998, title: 'رفيق', body: 'الإشعار الفوري وصل ✓' }] })
      return { ok: true, msg: 'اتبعت إشعار فوري. لو مظهرش فوق، الإشعارات مقفولة أو «رفيق» مكتوم من إعدادات الموبايل.' }
    } catch {
      return { ok: false, msg: 'أندرويد رفض يعرض الإشعار. افتح إعدادات الإشعارات وفعّلها.' }
    }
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

function Row({ ok, warn, icon: I, title, note, action, onAction }) {
  const tone = ok ? 'text-brand dark:text-brand-light' : warn ? 'text-amber-600 dark:text-amber-300' : 'text-rose-600 dark:text-rose-300'
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-2 py-2.5">
      <I size={17} className={'shrink-0 ' + tone} />
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-semibold text-nile dark:text-white">{title}</p>
        {note && <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">{note}</p>}
      </div>
      {ok ? <CheckCircle2 size={17} className="shrink-0 text-brand" />
        : action ? <button type="button" onClick={onAction} className="basis-full rounded-lg bg-nile px-2.5 py-2 text-xs font-bold text-white dark:bg-brand">{action}</button>
          : <XCircle size={17} className={'shrink-0 ' + tone} />}
    </li>
  )
}

function batteryGuide(m) {
  const b = String(m || '').toLowerCase()
  if (/xiaomi|redmi|poco/.test(b)) return 'شاومي: من إعدادات رفيق اختار «توفير البطارية» ← «بدون قيود»، وفعّل «التشغيل التلقائي» (Autostart)، وثبّت رفيق في شاشة التطبيقات الأخيرة.'
  if (/samsung/.test(b)) return 'سامسونج: الإعدادات ← البطارية ← حدود الاستخدام في الخلفية، وشيل رفيق من «التطبيقات النائمة» و«النائمة العميقة»، وخلّي بطارية رفيق «غير مقيّدة».'
  if (/huawei|honor/.test(b)) return 'هواوي: الإعدادات ← البطارية ← تشغيل التطبيقات، واختار رفيق «إدارة يدوية» وفعّل التشغيل التلقائي والتشغيل في الخلفية.'
  return `موبايلات ${m} بتقفل التطبيقات في الخلفية. من الإعدادات اختار البطارية ← «بدون قيود» لرفيق.`
}

export default function NotificationHealth() {
  const [state, setState] = useState('checking')
  const [info, setInfo] = useState(null)
  const [busy, setBusy] = useState('')
  const [result, setResult] = useState(null)
  const [showDetails, setShowDetails] = useState(false)
  const native = isNativeApp()

  const refresh = async () => {
    let s = 'unknown'
    try { s = await getNotificationPermissionState() } catch {}
    setState(s)
    // coming back from Android settings with notifications now on: register for server pushes too
    if (s === 'granted' && native) registerNativePushToken(false).catch(() => {})
    if (native) setInfo(await getDeviceNotificationInfo())
  }
  useEffect(() => {
    refresh()
    const onBack = () => { if (document.visibilityState !== 'hidden') refresh() }
    window.addEventListener('focus', onBack)
    document.addEventListener('visibilitychange', onBack)
    return () => { window.removeEventListener('focus', onBack); document.removeEventListener('visibilitychange', onBack) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const run = async (key, fn) => {
    setBusy(key); setResult(null)
    try {
      const r = await fn()
      const res = typeof r === 'string' ? { ok: !/مقدرتش|مقفول|تعذر|لازم|رفض/.test(r), msg: r } : r
      setResult({ key, ...res })
    } catch (e) { setResult({ key, ok: false, msg: 'فشل الاختبار: ' + (e?.message || 'خطأ غير معروف') }) }
    setBusy(''); refresh()
  }

  const allow = async () => {
    // Android shows its dialog only while the permission has never been refused; after that, settings is the only way
    if (state === 'denied' && native) {
      if (await openNotificationSettings()) { setResult({ key: 'perm', ok: true, msg: 'فعّل «السماح بالإشعارات» وارجع للتطبيق، الكارت هيتحدث لوحده.' }); return }
    }
    run('perm', async () => {
      const r = await requestAllNotificationPermissions()
      // same Android permission covers server pushes: link this device right away instead of on the next launch
      if (r.ok && native) await registerNativePushToken(false).catch(() => {})
      if (!r.ok && native && r.state === 'denied') await openNotificationSettings()
      if (r.ok && info && info.sdk < 33) return { ok: true, msg: 'نسخة أندرويد بتاعتك بتفعّل الإشعارات تلقائي من غير ما تسأل، وهي شغالة دلوقتي ✓' }
      return r
    })
  }

  const granted = state === 'granted' && (!info || info.notificationsEnabled !== false)
  const denied = state === 'denied' || (info && info.notificationsEnabled === false)
  const exactOk = !info || info.exactAlarms !== false
  const batteryOk = !info || info.batteryUnrestricted !== false
  const blocked = info?.blockedChannels?.length || 0
  const label = granted ? 'مفعّلة' : denied ? 'مقفولة' : state === 'unsupported' ? 'غير مدعومة' : state === 'checking' ? 'بنتأكد…' : 'مش مفعّلة'
  const allGood = granted && exactOk && !blocked

  return (
    <section className="rounded-[20px] border border-line bg-white p-4 dark:border-night-line dark:bg-night-2" aria-label="حالة أذونات الإشعار">
      <div className="flex items-start gap-3">
        <span className={'grid h-10 w-10 shrink-0 place-items-center rounded-xl ' + (allGood ? 'bg-mint-wash text-brand dark:bg-brand/20' : 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300')}><BellRing size={19} /></span>
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-bold text-nile dark:text-white">أذونات الإشعار <span className={'mt-1 block w-fit rounded-full px-2 py-0.5 text-xs font-semibold ' + (granted ? 'bg-mint-wash text-brand dark:bg-brand/20' : denied ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300' : 'bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-200')}>{label}</span></p>
          {(granted||denied)&&<p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">
            {allGood ? 'كل حاجة جاهزة. جرّب كل نوع لوحده عشان تتأكد إنه بيوصلك.' : (HEALTH_FEATURES?'عشان توصلك أوقات الصلاة والأدوية وتجديد أوراقك، صلّح البنود اللي تحت.':'عشان توصلك أوقات الصلاة وتجديد أوراقك، صلّح البنود اللي تحت.')}
          </p>}
        </div>
      </div>

      {state !== 'unsupported' && (
        <ul className="mt-2 divide-y divide-line dark:divide-night-line">
          {(granted||denied)?<Row ok={granted} icon={BellRing} title="إذن الإشعارات"
            note={granted ? null : denied ? (native ? 'اترفض قبل كده، فأندرويد مش هيسأل تاني. فعّله من الإعدادات.' : 'افتح إعدادات الموقع من علامة القفل جنب الرابط واسمح بالإشعارات.') : 'هيظهرلك طلب من أندرويد، اختار «السماح».'}
            action={busy === 'perm' ? 'جاري…' : denied && native ? 'افتح الإعدادات' : 'اسمح'} onAction={allow} />:<li className="py-2"><button type="button" data-testid="notif-allow" onClick={allow} disabled={!!busy} className="min-h-11 w-full rounded-xl bg-brand px-4 text-sm font-bold text-white disabled:opacity-60">{busy==='perm'?'جاري…':'اسمح'}</button></li>}
          {native && info && info.sdk >= 31 && (
            <Row ok={exactOk} warn icon={AlarmClock} title="المنبهات والتذكيرات"
              note={exactOk ? null : (HEALTH_FEATURES?'من غيرها أندرويد ممكن يأخر الأذان والأدوية دقايق.':'من غيرها أندرويد ممكن يأخر الأذان والتذكيرات دقايق.')} action="فعّلها" onAction={async () => { await openExactAlarmSettings() }} />
          )}
          {native && info && blocked > 0 && (
            <Row ok={false} icon={Settings2} title={`${blocked} نوع إشعارات مقفول`} note="فيه قنوات إشعار لرفيق مقفولة من الإعدادات (زي الأذان أو العيلة)." action="افتح" onAction={openNotificationSettings} />
          )}
          {native && info && (!batteryOk || isAggressiveOem(info.manufacturer)) && (
            <Row ok={batteryOk && !isAggressiveOem(info.manufacturer)} warn icon={BatteryCharging} title="توفير البطارية"
              note={batteryGuide(info.manufacturer)} action="افتح" onAction={openAppSettings} />
          )}
        </ul>
      )}

      <button type="button" onClick={() => setShowDetails(v => !v)} className="mt-3 flex w-full items-center justify-center gap-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
        اختبار الإشعارات وتفاصيل للدعم الفني <ChevronDown size={13} className={showDetails ? 'rotate-180' : ''} />
      </button>
      {result && (
        <div role="status" className={'mt-3 rounded-xl px-3 py-2.5 text-xs leading-5 ' + (result.ok ? 'bg-mint-wash text-nile dark:bg-brand/15 dark:text-white' : 'bg-rose-50 text-rose-900 dark:bg-rose-950/40 dark:text-rose-200')}>
          <p className="flex items-start gap-2">{result.ok ? <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-brand" /> : <XCircle size={15} className="mt-0.5 shrink-0" />}{result.msg}</p>
          {result.needsExact && native && <button type="button" onClick={openExactAlarmSettings} className="mt-2 rounded-lg bg-nile px-3 py-1.5 text-xs font-bold text-white dark:bg-brand">فعّل المنبهات والتذكيرات</button>}
        </div>
      )}

      {showDetails && (
        <>
      {state !== 'unsupported' && (
        <div className="mt-2 grid grid-cols-2 gap-2 min-[380px]:grid-cols-4">
          {[['prayer', 'تنبيه صلاة', Timer, () => scheduleTestNotification(5), 'بعد 5 ثواني'], ['prayer1', 'أذان بعد دقيقة', AlarmClock, () => scheduleTestNotification(60), 'اقفل الشاشة'], ...(HEALTH_FEATURES ? [['family', 'تذكير دوا', Pill, testReminder, 'بعد 5 ثواني']] : []), ['now', 'إشعار فوري', Zap, instantNotification, 'دلوقتي']].map(([k, l, I, fn, when]) => (
            <button key={k} type="button" disabled={!!busy || !granted} onClick={() => run(k, fn)} className="flex flex-col items-center gap-1.5 rounded-xl border border-line px-2 py-3 text-xs font-semibold text-nile transition-colors hover:border-brand/40 disabled:opacity-45 dark:border-night-line dark:text-slate-100">
              <I size={18} className="text-brand dark:text-brand-light" />{busy === k ? 'جاري…' : l}
              <span className="text-xs font-normal text-slate-600 dark:text-slate-400">{when}</span>
            </button>
          ))}
        </div>
      )}
      {!granted && state !== 'unsupported' && <p className="mt-2 text-center text-xs text-slate-600 dark:text-slate-400">أزرار التجربة بتشتغل بعد ما تسمح بالإشعارات.</p>}

        <pre dir="ltr" className="mt-2 overflow-x-auto rounded-lg bg-paper p-2.5 text-xs leading-4 text-slate-600 dark:bg-night dark:text-slate-300">{[
          `app ${APP_VERSION} (${APP_BUILD}) · ${native ? 'android app' : 'web'}`,
          `permission: ${state}`,
          info ? `android ${info.release} (sdk ${info.sdk}) · ${info.manufacturer} ${info.model}` : native ? 'native info: unavailable (update the APK)' : '',
          info ? `enabled=${info.notificationsEnabled} exact=${info.exactAlarms} battery=${info.batteryUnrestricted} channels=${info.channelCount} blocked=${(info.blockedChannels || []).join(',') || '-'}` : ''
        ].filter(Boolean).join('\n')}</pre>
        </>
      )}
    </section>
  )
}
