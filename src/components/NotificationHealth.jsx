import { englishUiText } from '../utils/englishUiText.js'
import { getSavedLang } from '../utils/i18nData'
// "Are notifications working?" card at the top of the profile. It checks every link in the chain on
// Android (permission, exact alarms, battery restrictions, blocked channels) and offers a one-tap fix
// for each broken link. Profile-card test buttons and the diagnostics dump were removed, not moved.
// The ordinary test notification still runs from the notifications sheet; the instant test no longer exists.
import { useEffect, useState } from 'react'
import { AlarmClock, BatteryCharging, BellRing, CheckCircle2, Settings2, XCircle } from 'lucide-react'
import { requestAllNotificationPermissions } from '../utils/notificationPrefs'
import { isAggressiveOem, isNativeApp, openAppSettings, openExactAlarmSettings, openNotificationSettings } from '../utils/nativeSystem'
import { announceNotificationPermission, notificationSummary, onNotificationPermission, readNotificationPermission } from '../utils/permissionTruth'
import { registerNativePushToken } from '../firebase'
import { askedBefore, markAsked, notifAction } from '../utils/notifAction'


function Row({ ok, warn, icon: I, title, note, action, onAction }) {
  const tone = ok ? 'text-brand dark:text-brand-light' : warn ? 'text-amber-600 dark:text-amber-300' : 'text-rose-600 dark:text-rose-300'
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-2 py-2.5">
      <I size={17} className={'shrink-0 ' + tone} />
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-semibold text-nile dark:text-white">{title}</p>
        {note && <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">{note}</p>}
      </div>
      {ok ? <CheckCircle2 size={17} className="shrink-0 text-brand dark:text-brand-light" />
        : action ? <button type="button" onClick={onAction} className="inline-flex min-h-11 basis-full items-center justify-center rounded-lg border border-line bg-transparent px-2.5 py-2 text-xs font-bold text-brand dark:border-night-line dark:text-mint">{action}</button>
          : <XCircle size={17} className={'shrink-0 ' + tone} />}
    </li>
  )
}

function batteryGuide(m, en = false) {
  const b = String(m || '').toLowerCase()
  // The steps are the same words on every phone; only the language changes. English instructions are the phone's own
  // menu names, which is what the reader will look for (23 Dec 2026).
  if (/xiaomi|redmi|poco/.test(b)) return en
    ? 'Xiaomi: in Rafeeq\u2019s settings choose Battery saver \u2190 No restrictions, turn on Autostart, and lock Rafeeq in the recent apps screen.'
    : 'شاومي: من إعدادات رفيق اختار «توفير البطارية» ← «بدون قيود»، وفعّل «التشغيل التلقائي» (Autostart)، وثبّت رفيق في شاشة التطبيقات الأخيرة.'
  if (/samsung/.test(b)) return en
    ? 'Samsung: Settings \u2190 Battery \u2190 Background usage limits, remove Rafeeq from Sleeping apps and Deep sleeping apps, and set its battery use to Unrestricted.'
    : 'سامسونج: الإعدادات ← البطارية ← حدود الاستخدام في الخلفية، وشيل رفيق من «التطبيقات النائمة» و«النائمة العميقة»، وخلّي بطارية رفيق «غير مقيّدة».'
  if (/huawei|honor/.test(b)) return en
    ? 'Huawei: Settings \u2190 Battery \u2190 App launch, set Rafeeq to Manage manually and turn on Auto-launch and Run in background.'
    : 'هواوي: الإعدادات ← البطارية ← تشغيل التطبيقات، واختار رفيق «إدارة يدوية» وفعّل التشغيل التلقائي والتشغيل في الخلفية.'
  return en
    ? `${m} phones close apps in the background. In Settings choose Battery \u2190 No restrictions for Rafeeq.`
    : `موبايلات ${m} بتقفل التطبيقات في الخلفية. من الإعدادات اختار البطارية ← «بدون قيود» لرفيق.`
}
export default function NotificationHealth() {
  // One verdict object carries the chip, the summary line and every row, so the card cannot show a
  // red «مقفولة» chip above a sentence that says everything is ready.
  const [verdict, setVerdict] = useState(null)
  const [busy, setBusy] = useState('')
  const [result, setResult] = useState(null)
  const native = isNativeApp()

  const refresh = async () => {
    const v = await readNotificationPermission().catch(() => null)
    setVerdict(v)
    // coming back from Android settings with notifications now on: register for server pushes too
    if (v?.granted && native) registerNativePushToken(false).catch(() => {})
  }
  useEffect(() => {
    refresh()
    const onBack = () => { if (document.visibilityState !== 'hidden') refresh() }
    const off = onNotificationPermission(refresh)
    window.addEventListener('focus', onBack)
    document.addEventListener('visibilitychange', onBack)
    return () => { off(); window.removeEventListener('focus', onBack); document.removeEventListener('visibilitychange', onBack) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const run = async (key, fn) => {
    setBusy(key); setResult(null)
    try {
      const r = await fn()
      // Ahmed, 8 Dec: the verdict is the call's own result. Reading success out of the words in a message made the
      // card guess, and this card is what a person uses to decide whether the adhan will arrive.
      setResult(r && typeof r === 'object' && typeof r.ok === 'boolean' ? { key, ...r } : { key, ok: false, msg: 'الاختبار مرجّعش نتيجة. جرّب تاني، ولو فضل كده شوف إعدادات الإشعارات.' })
    } catch (e) {
      try { console.warn('notification test failed', e) } catch {}
      setResult({ key, ok: false, msg: 'الاختبار مرجّعش نتيجة. جرّب تاني، ولو فضل كده شوف إعدادات الإشعارات.' })
    }
    setBusy(''); refresh()
  }

  const allow = async () => {
    // Android shows its dialog only while the permission has never been refused; after that, settings is the only way
    if (notifAction({ granted, needsSettings: verdict?.needsSettings, native, asked: askedBefore() }) === 'settings') {
      if (await openNotificationSettings()) { setResult({ key: 'perm', ok: true, msg: 'فعّل «السماح بالإشعارات» وارجع للتطبيق، الكارت هيتحدث لوحده.' }); return }
    }
    run('perm', async () => {
      markAsked()
      const r = await requestAllNotificationPermissions()
      // same Android permission covers server pushes: link this device right away instead of on the next launch
      if (r.ok && native) await registerNativePushToken(false).catch(() => {})
      // every other screen that offers this request hears about it, so none of them asks again
      if (r.ok) announceNotificationPermission()
      // Item 64: the adhan lands on the minute only with exact alarms, and Android grants those from
      // its own screen. Asking here, the moment notifications were just granted, is the same request
      // the first-run screen makes - the profile row stays for whoever backs out of it.
      if (!r.ok && native && r.state === 'denied') await openNotificationSettings()
      if (r.ok && native && verdict?.hasDeviceInfo && !verdict?.exactAlarms) { await openExactAlarmSettings(); return { ok: true, msg: 'الإشعارات اتفعّلت. فاضل المنبهات الدقيقة عشان الأذان يجي في معاده.' } }
      return r
    })
  }

  const v = verdict
  const granted = !!v?.granted
  const denied = !!v?.needsSettings
  const exactOk = !v || v.exactAlarms
  const batteryOk = !v || v.batteryUnrestricted
  const blocked = v?.blockedChannels || 0
  const label = v ? v.label : 'بنتأكد…'
  const summary = v ? notificationSummary(v, { blockedChannels: blocked, fixNote: 'عشان توصلك أوقات الصلاة وتذكيرات تجديد أوراقك، راجع البنود اللي تحت.' }) : ''
  const tone = granted ? 'bg-mint-wash text-brand dark:bg-brand/20 dark:text-brand-light' : denied ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300' : 'bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-200'

  return (
    <section className="rounded-[20px] border border-line bg-white p-4 dark:border-night-line dark:bg-night-2" aria-label={englishUiText("حالة أذونات الإشعارات")}>
      <div className="flex items-start gap-3">
        <span className={'grid h-10 w-10 shrink-0 place-items-center rounded-xl ' + (granted && exactOk && batteryOk && !blocked ? 'bg-mint-wash text-brand dark:bg-brand/20' : 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300')}><BellRing size={19} /></span>
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-bold text-nile dark:text-white">{englishUiText("أذونات الإشعارات")}{" "}<span className={'ms-1 inline-block rounded-full px-2 py-0.5 align-middle text-xs font-semibold ' + tone}>{label}</span></p>
          {v && v.status !== 'unknown' && v.status !== 'ask' && <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">{summary}</p>}
        </div>
      </div>

      {v?.status === 'ask' && (
        <button type="button" data-testid="notif-allow" onClick={allow} disabled={!!busy} className="mt-2 inline-flex min-h-11 items-center rounded-xl border border-line bg-transparent px-3 text-xs font-bold text-brand dark:border-night-line dark:text-mint disabled:bg-slate-200 dark:disabled:bg-night-line dark:disabled:text-slate-400">{busy === 'perm' ? 'جاري…' : 'اسمح'}</button>
      )}
      {denied && (
        <button type="button" onClick={allow} disabled={!!busy} className="mt-2 inline-flex min-h-11 items-center rounded-xl border border-line bg-transparent px-3 text-xs font-bold text-brand dark:border-night-line dark:text-mint disabled:bg-slate-200 dark:disabled:bg-night-line dark:disabled:text-slate-400">{busy === 'perm' ? 'جاري…' : 'افتح الإعدادات'}</button>
      )}

      {v?.status !== 'unsupported' && native && v?.hasDeviceInfo && (v.blockedChannels > 0 || !exactOk || !batteryOk || v.aggressiveOem) && (
        <ul className="mt-2 divide-y divide-line dark:divide-night-line">
          {native && v?.hasDeviceInfo && v.blockedChannels > 0 && (
            <Row ok={false} icon={Settings2} title={`قنوات الإشعارات مقفولة (${blocked})`} note="فيه قنوات إشعار لرفيق مقفولة من الإعدادات (زي الأذان أو التذكيرات)." action="افتح" onAction={openNotificationSettings} />
          )}
          {native && v?.hasDeviceInfo && (
            <Row ok={exactOk} warn icon={AlarmClock} title={englishUiText("المنبهات والتذكيرات")}
              note={exactOk ? null : 'من غيرها أندرويد ممكن يأخر الأذان والتذكيرات دقايق.'} action="فعّلها" onAction={async () => { await openExactAlarmSettings() }} />
          )}
          {native && v?.hasDeviceInfo && (!batteryOk || v.aggressiveOem) && (
            <Row ok={batteryOk && !v.aggressiveOem} warn icon={BatteryCharging} title={englishUiText("توفير البطارية")}
              note={batteryGuide(v.manufacturer, getSavedLang() === 'en')} action={englishUiText('افتح')} onAction={openAppSettings} />
          )}
        </ul>
      )}

      {result && (
        <div role="status" className={'mt-3 rounded-xl px-3 py-2.5 text-xs leading-5 ' + (result.ok ? 'bg-mint-wash text-nile dark:bg-brand/15 dark:text-white' : 'bg-rose-50 text-rose-900 dark:bg-rose-950/40 dark:text-rose-200')}>
          <p className="flex items-start gap-2">{result.ok ? <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-brand" /> : <XCircle size={15} className="mt-0.5 shrink-0" />}{result.msg}</p>
          {result.needsExact && native && <button type="button" onClick={openExactAlarmSettings} className="mt-2 inline-flex min-h-11 items-center rounded-lg bg-nile px-3 py-1.5 text-xs font-bold text-white dark:bg-brand">{englishUiText("فعّل المنبهات والتذكيرات")}</button>}
        </div>
      )}

    </section>
  )
}
