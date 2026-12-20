import { englishUiText } from '../utils/englishUiText.js'
// First-open permissions screen: GPS + notifications + a Google account for sync, plus a
// battery-exemption pointer. Shows once (rfq_perms_done flag) and can be skipped; every grant
// stays changeable later from the profile. Battery uses a settings deep link only — Play policy
// forbids the direct battery-exemption system dialog.
import { useEffect, useRef, useState } from 'react'
import { useModal } from '../utils/useModal'
import { onAuthStateChanged } from 'firebase/auth'
import { AlarmClock, BatteryCharging, BellRing, CheckCircle2, Loader2, MapPin, User } from 'lucide-react'
import { announceLocationPermission, getCurrentCoords, getLocationPermissionState } from '../utils/location'
import { requestAllNotificationPermissions } from '../utils/notificationPrefs'
import { getDeviceNotificationInfo, isNativeApp, openAppSettings, openExactAlarmSettings, openNotificationSettings } from '../utils/nativeSystem'
import { announceNotificationPermission, readNotificationPermission } from '../utils/permissionTruth'
import { googleErrorText, logGoogleSignInFailure, signInWithGoogle } from '../utils/googleAuth'
import { auth, registerNativePushToken } from '../firebase'
import GoogleSignInButton from './GoogleSignInButton'

// The icon tile and the action button are the app's own brand tokens, not slate greys: on the dark
// theme a slate tile is a near-black hole in a teal card, and on the light theme a slate button reads
// as disabled. (Ahmed, 9 Dec: «الالوان بتاعتها مش مظبوطة».)
function Row({ icon: I, title, note, hint, state, busy, actionLabel, onAction, action, error }) {
  const granted = state === 'granted'
  return (
    <li className="flex items-start gap-3 py-3">
      <span className={'grid h-10 w-10 shrink-0 place-items-center rounded-xl ' + (granted ? 'bg-brand/20 text-brand-light' : 'bg-white/10 text-brand-light')}><I size={19} /></span>
      <div className="min-w-0 flex-1">
        <p className="text-[14px] font-bold text-white">{title}</p>
        <p className="mt-0.5 text-xs leading-5 text-slate-300">{note}</p>
        {!granted && !error && hint && <p className="mt-0.5 text-xs leading-5 text-slate-300">{hint}</p>}
        {!granted && state !== 'checking' && (action || <button type="button" disabled={busy} aria-busy={busy || undefined} onClick={onAction} className="mt-2 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-brand/30 bg-mint-wash px-4 text-xs font-bold text-brand-ink transition active:scale-[0.99] disabled:bg-slate-200 disabled:text-slate-500 dark:disabled:bg-night-line dark:disabled:text-slate-400 dark:border-brand/40 dark:bg-brand/15 dark:text-brand-light">{busy ? <><Loader2 size={14} className="motion-safe:animate-spin" aria-hidden="true" />{actionLabel}</> : actionLabel}</button>)}
        {/* The reason a permission was refused belongs in the row it happened in, where the person is
            looking, not in a toast that leaves before they have read it. */}
        {error && <p role="alert" className="mt-1.5 text-xs font-bold leading-5 text-rose-400">{error}</p>}
      </div>
      {granted && <CheckCircle2 size={18} className="mt-2 shrink-0 text-brand-light" />}
    </li>
  )
}

export default function FirstRunPermissions({ onClose, lang = 'ar', initialStep = 1 }) {
  const en = lang === 'en'
  const panel = useModal(true, () => onClose('skip'))
  const native = isNativeApp()
  const [loc, setLoc] = useState('checking')
  const [notif, setNotif] = useState('checking')
  const [battery, setBattery] = useState('unknown') // 'ok' | 'restricted' | 'unknown' (native only)
  // Exact alarms are what make the adhan land on the minute instead of whenever Android next wakes the
  // app. They cannot be granted from inside the app - Android only grants them from its own settings
  // screen - so the honest reading of "on by default with the notifications" is: asked in the same
  // breath as the notification permission, once, instead of waiting to be discovered in the profile.
  const [exact, setExact] = useState('unknown') // 'ok' | 'off' | 'unknown' (native only)
  const [sdk, setSdk] = useState(0)
  const [busy, setBusy] = useState('')
  // Two steps, because the sheet must not scroll: Ahmed, 9 Dec 00:55 on this screen - «لا سكرول ولا تقصير — لو المحتوى
  // مش داخل، قسّمه صفحات بدل ما تقص النص أو تخليه يسكرول». Step one is what makes the app work; step two is the
  // account and the battery pointer.
  // Welcome before permissions, first run only: reopening from «حسابي» (flag already
  // set) goes straight to the rows. Whoever skips meets each permission again only
  // where it is actually needed (qibla/offices/camera/notifications ask in context).
  const firstRun = (() => { try { return localStorage.getItem('rfq_perms_done') !== '1' } catch { return false } })()
  const [step, setStep] = useState(initialStep === 2 ? 2 : firstRun ? 0 : 1)
  // 'guest' | 'signed' — an anonymous session is a guest, not an account: it syncs nothing.
  // Seeded from the session that already exists so the row is never buttonless while auth settles.
  const [acct, setAcct] = useState(() => (auth.currentUser && !auth.currentUser.isAnonymous && auth.currentUser.email) ? 'signed' : 'guest')
  const [acctEmail, setAcctEmail] = useState(() => (auth.currentUser && !auth.currentUser.isAnonymous && auth.currentUser.email) ? (auth.currentUser.email || '') : '')
  const [acctErr, setAcctErr] = useState('')
  const [locErr, setLocErr] = useState('')
  // One sentence for "Android will not ask again", so the sheet and the profile say the same thing.
  const refusedBefore = en ? 'It was refused before, so Android will not ask again. Turn it on from settings.' : 'الطلب اترفض قبل كده، فأندرويد مش هيسأل تاني. فعّلها من الإعدادات.'
  const [notifErr, setNotifErr] = useState('')
  // A failure message below the fold is a message that does not exist: bring it into view.
  const acctErrRef = useRef(null)
  useEffect(() => { if (acctErr) acctErrRef.current?.scrollIntoView({ block: 'nearest' }) }, [acctErr])

  // The row shows what the device says, not what the last call wished for: a grant with the app's
  // own notification switch off still delivers nothing, so it reads as «needs settings» here.
  const readNotif = () => readNotificationPermission().then(v => {
    setNotif(v.granted ? 'granted' : v.needsSettings ? 'denied' : v.status === 'unsupported' ? 'unsupported' : 'ask')
  }).catch(() => setNotif('unknown'))

  useEffect(() => {
    let live = true
    getLocationPermissionState().then(s => { if (live) setLoc(s) }).catch(() => { if (live) setLoc('unknown') })
    readNotificationPermission().then(v => { if (live) setNotif(v.granted ? 'granted' : v.needsSettings ? 'denied' : v.status === 'unsupported' ? 'unsupported' : 'ask') }).catch(() => { if (live) setNotif('unknown') })
    if (native) getDeviceNotificationInfo().then(i => { if (!live) return
      setBattery(i?.batteryUnrestricted === true ? 'ok' : 'restricted')
      setExact(i?.exactAlarms === false ? 'off' : 'ok')
      setSdk(Number(i?.sdk) || 0)
    }).catch(() => { if (live) { setBattery('unknown'); setExact('unknown') } })
    return () => { live = false }
  }, [])

  // The account row follows the real session: signing in here ticks it, signing out unticks it.
  useEffect(() => {
    const off = onAuthStateChanged(auth, u => {
      const signed = !!(u && !u.isAnonymous && u.email)
      setAcct(signed ? 'signed' : 'guest')
      setAcctEmail(signed ? (u.email || '') : '')
    })
    return () => { try { off() } catch {} }
  }, [])

  // Coming back from Android settings: re-read both states so granted rows tick themselves.
  useEffect(() => {
    const onBack = () => {
      if (document.visibilityState === 'hidden') return
      getLocationPermissionState().then(setLoc).catch(() => {})
      readNotif()
      if (native) getDeviceNotificationInfo().then(i => {
        setBattery(i?.batteryUnrestricted === true ? 'ok' : 'restricted')
        setExact(i?.exactAlarms === false ? 'off' : 'ok')
        setSdk(Number(i?.sdk) || 0)
      }).catch(() => setBattery('unknown'))
    }
    window.addEventListener('focus', onBack)
    document.addEventListener('visibilitychange', onBack)
    return () => { window.removeEventListener('focus', onBack); document.removeEventListener('visibilitychange', onBack) }
  }, [])

  const askLocation = async () => {
    setBusy('loc')
    setLocErr('')
    try {
      // Android shows its dialog only while the permission was never refused; after that, settings is the only way
      if (native && loc === 'denied') { await openAppSettings(); return }
      const res = await getCurrentCoords()
      if (res?.ok) { setLoc('granted'); return }
      // getCurrentCoords already says why it failed and where to fix it. That sentence is the message.
      setLocErr(res?.error || '')
      setLoc(await getLocationPermissionState().catch(() => 'unknown'))
      // The prayer card on the home screen shows the same refusal, and it is mounted behind this sheet.
      announceLocationPermission()
    } finally { setBusy('') }
  }

  const askAccount = async () => {
    setBusy('acct')
    setAcctErr('')
    try {
      await signInWithGoogle()
      // onAuthStateChanged flips the row; a refused or failed sign-in leaves it exactly where it was
    } catch (e) { setAcctErr(googleErrorText(e)); logGoogleSignInFailure(e) } finally { setBusy('') }
  }

  const askExactAlarms = async () => {
    setBusy('exact')
    try {
      await openExactAlarmSettings()
      try { localStorage.setItem('rfq_exact_alarm_asked', '1') } catch {}
    } finally { setBusy('') }
  }

  const askNotifications = async () => {
    setBusy('notif')
    setNotifErr('')
    try {
      if (native && notif === 'denied') { await openNotificationSettings(); return }
      const r = await requestAllNotificationPermissions()
      if (r?.ok) {
        // same Android permission covers server pushes: link this device right away
        if (native) registerNativePushToken(false).catch(() => {})
        // Re-read the whole chain before ticking: Android can report the grant while the app's own
        // notification switch is off, and this screen must show what is true, not what the call said.
        const v = await readNotificationPermission().catch(() => null)
        if (v?.granted) setNotif('granted')
        else setNotif('denied')
        // every other screen that offers this request hears about it, so none of them asks again
        announceNotificationPermission()
        // The notification grant is the moment to ask for exact alarms too, not the profile card a
        // week later. Android grants this only from its own screen, so the app takes the person there
        // once, right here, and the row below stays for anyone who backs out.
        if (native && sdk >= 31 && exact === 'off') await askExactAlarms()
      } else {
        setNotif(r?.state === 'denied' ? 'denied' : 'unknown')
        // requestAllNotificationPermissions already writes the sentence that explains the refusal.
        setNotifErr(r?.msg || '')
      }
    } finally { setBusy('') }
  }

  // A refused notification permission is also the end of the exact-alarm ask: Android only grants that
  // one from its own screen, and the flow reaches it from the notification grant. Saying so is the
  // honest version of leaving a button there that cannot work.
  const notifBlocked = notif === 'denied'
  const exactBlockedNote = en
    ? 'Notifications are refused, so an exact alarm cannot be set until you allow them.'
    : 'الإشعارات مرفوضة، فمش هنقدر نظبط منبه دقيق غير لما تسمح بيها.'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#04121A]/95 p-5" role="dialog" aria-modal="true" aria-label={en ? 'App permissions' : 'صلاحيات التطبيق'}>
      <div ref={panel} tabIndex={-1} dir={en ? 'ltr' : 'rtl'} className="flex w-full max-w-sm flex-col rounded-3xl border border-white/10 bg-[#091D20] text-start text-white shadow-xl">
        {step > 0 && <div className="flex items-center justify-between px-6 pt-4">
          {step > 0 && <button type="button" onClick={() => onClose('skip')} className="inline-flex min-h-11 items-center rounded-xl border border-white/15 px-3.5 text-xs font-semibold text-slate-300">{en ? 'Skip for now' : 'تخطى دلوقتي'}</button>}
          {/* Flex row in RTL, not a bidi run: the order of the three parts is fixed by the box, so «1 من 2» always reads with
              the step on the right. Muse caught the reversed counter in the screenshot. */}
          {step > 0 && (en
            ? <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-400"><bdi>{step}</bdi><span>of</span><bdi>2</bdi></span>
            : <span dir="rtl" className="inline-flex items-center gap-1 text-xs font-bold text-slate-400"><bdi>{step}</bdi><span>{englishUiText("من", lang)}</span><bdi>2</bdi></span>)}
        </div>}
        <div className="px-6 pb-2 pt-2">
        {step === 0 ? <>
        <h3 className="text-xl font-bold text-white">{en ? 'Welcome to Rafeeq' : 'أهلًا بيك في رفيق'}</h3>
        <p className="mt-2 text-[15px] font-semibold leading-6 text-white">{en ? 'Your prayers, services and transport in one place.' : 'صلاتك وخدماتك ومواصلاتك في مكان واحد.'}</p>
        <p className="mb-2 mt-2 text-xs leading-5 text-slate-300">{en ? 'Two quick setup steps so prayer times and alerts work properly. If you skip now, each permission is asked again only when you actually need it.' : 'خطوتين ظبط سريع عشان المواقيت والتنبيهات تشتغل صح. ولو تخطيت دلوقتي، هنطلب كل إذن تاني بس لما تحتاجه فعلًا.'}</p>
        </> : <>
        <h3 className="text-lg font-bold text-white">{step === 1 ? (en ? 'Let us set Rafeeq up on your phone' : 'خلينا نظبط رفيق على موبايلك') : (en ? 'Your account and battery' : 'حسابك والبطارية')}</h3>
        <p className="mb-2 mt-1 text-xs leading-5 text-slate-300">{step === 1 ? (en ? 'A quick setup so the important services work properly. You can skip it now and come back any time from «Account».' : 'شوية ظبط سريع عشان الخدمات المهمة تشتغل صح. تقدر تتخطى دلوقتي وترجع لهم في أي وقت من «حسابي».') : (en ? 'Optional, and changeable later from «Account».' : 'اختياري، وتقدر تغيّره في أي وقت من «حسابي».')}</p>
        </>}
        <ul className="divide-y divide-white/10">
          {step === 1 && <>
          <Row icon={MapPin} title={en ? 'Location (GPS)' : 'الموقع (GPS)'} note={en ? 'So prayer times and the weather match your exact place.' : 'عشان مواقيت الصلاة والطقس يتظبطوا على مكانك بالظبط.'} state={loc} busy={busy === 'loc'} hint={native && loc === 'denied' ? refusedBefore : ''} actionLabel={native && loc === 'denied' ? (en ? 'Open settings' : 'افتح الإعدادات') : (en ? 'Allow location' : 'اسمح بالموقع')} onAction={askLocation} error={locErr} />
          {native && sdk >= 31 && exact === 'off' && <Row icon={AlarmClock} title={en ? 'Alarms and reminders' : 'المنبهات والتذكيرات'} note={en ? 'Without it Android can delay the adhan and your reminders by minutes. It is asked together with the notifications, and you can change it any time from Account.' : 'من غيرها أندرويد ممكن يأخر الأذان وتذكيراتك دقايق. بنطلبها مع الإشعارات في نفس الخطوة، وتقدر تغيّرها في أي وقت من «حسابك».'} state={exact === 'ok' ? 'granted' : 'unknown'} busy={busy === 'exact'} actionLabel={notifBlocked ? (en ? 'Open settings' : 'افتح الإعدادات') : (en ? 'Allow exact alarms' : 'اسمح بالمنبهات الدقيقة')} onAction={notifBlocked ? openNotificationSettings : askExactAlarms} error={notifBlocked ? exactBlockedNote : ''} />}
          <Row icon={BellRing} title={en ? 'Notifications' : 'الإشعارات'} note={en ? 'So the adhan alert and your important reminders arrive on time.' : 'عشان يوصلك تنبيه الأذان وتنبيهاتك المهمة في ميعادها.'} state={notif} busy={busy === 'notif'} hint={native && notif === 'denied' ? refusedBefore : ''} actionLabel={native && notif === 'denied' ? (en ? 'Open settings' : 'افتح الإعدادات') : (en ? 'Allow notifications' : 'اسمح بالإشعارات')} onAction={askNotifications} error={notifErr} />
          </>}
          {step === 2 && <>
          <Row icon={User} title={acct === 'signed' ? (en ? 'Your account' : 'حسابك') : (en ? 'Sign in' : 'سجّل دخولك')} note={acct === 'signed' ? <span dir="ltr">{acctEmail}</span> : (en ? 'The app works without an account. If you sign in with Google, our replies and your messages reach you on any device, and you get an invite code and points.' : 'التطبيق شغال من غير حساب. لو سجّلت بجوجل هتوصلك ردودنا ورسائلك على أي جهاز، وتاخد كود دعوة ونقاط.')} state={acct === 'signed' ? 'granted' : acct} busy={busy === 'acct'} actionLabel={en ? 'Continue with Google' : 'المتابعة بجوجل'} onAction={askAccount} action={acct === 'signed' ? null : <div className="mt-2"><GoogleSignInButton busy={busy === 'acct'} onClick={askAccount} lang={en ? 'en' : 'ar'} label={en ? 'Continue with Google' : 'المتابعة بجوجل'} /><p className="mt-1.5 text-center text-[12px] leading-5 text-slate-500 dark:text-slate-400">{en ? 'Signing in is optional: «Let\'s start» works without an account.' : 'مش لازم تسجّل دلوقتي — تقدر تكمّل من غير حساب وتفتح التطبيق.'}</p></div>} />
          {native && (
            <li className="flex items-start gap-3 py-3">
              <span className={'grid h-10 w-10 shrink-0 place-items-center rounded-xl ' + (battery === 'ok' ? 'bg-mint-wash text-brand dark:bg-brand/20 dark:text-brand-light' : 'bg-mint-wash text-brand-ink dark:bg-brand/15 dark:text-brand-light')}><BatteryCharging size={19} /></span>
              <div className="min-w-0 flex-1">
                <p className="text-[14px] font-bold text-nile dark:text-white">{en ? 'Battery saving' : 'توفير البطارية'}</p>
                <p className="mt-0.5 text-xs leading-5 text-slate-500 dark:text-slate-400">{battery === 'ok' ? (en ? 'Rafeeq is unrestricted on battery. That makes a delayed adhan or alert less likely, though Android or the device settings can still affect it.' : 'بطارية رفيق من غير قيود. ده يقلل احتمال تأخير الأذان والتنبيهات، لكن أندرويد أو إعدادات الجهاز ممكن تأثر عليها.') : battery === 'restricted' ? (en ? 'This opens the app settings: go to «Battery» and set it to «Unrestricted» so the adhan and alerts are not delayed.' : 'هيفتحلك إعدادات التطبيق: ادخل على «البطارية» وخلّيها «بدون قيود» عشان الأذان والتنبيهات ما تتأخرش.') : (en ? 'We cannot check the battery setting right now.' : 'مش قادرين نتحقق من البطارية دلوقتي.')}</p>
                {battery === 'restricted' && <button type="button" onClick={() => { Promise.resolve(openAppSettings()).catch(() => {}) }} className="mt-2 inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-brand/30 bg-mint-wash px-4 text-xs font-bold text-brand-ink active:scale-[0.99] dark:border-brand/40 dark:bg-brand/15 dark:text-brand-light">{en ? 'Open settings' : 'افتح الإعدادات'}</button>}
                {battery === 'unknown' && <button type="button" onClick={() => { getDeviceNotificationInfo().then(i => setBattery(i?.batteryUnrestricted === true ? 'ok' : 'restricted')).catch(() => setBattery('unknown')) }} className="mt-2 inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-brand/30 bg-mint-wash px-4 text-xs font-bold text-brand-ink active:scale-[0.99] dark:border-brand/40 dark:bg-brand/15 dark:text-brand-light">{en ? 'Check again' : 'اتأكد تاني'}</button>}
              </div>
              {battery === 'ok' && <CheckCircle2 size={18} className="mt-2 shrink-0 text-brand dark:text-brand-light" />}
            </li>
          )}
          </>}
        </ul>
        {acctErr && (
          <p ref={acctErrRef} role="alert" className="mt-2 text-xs font-bold text-rose-600">
            {acctErr}
          </p>
        )}
        </div>
        <div className={'flex items-center gap-2 border-t border-white/10 px-6 py-3 ' + (step === 0 ? 'justify-between' : 'justify-end')}>
          {step === 0
            ? <><button type="button" onClick={() => onClose('skip')} className="min-h-11 rounded-xl border border-white/25 px-5 py-2.5 text-xs font-bold text-white">{en ? 'Skip for now' : 'تخطى دلوقتي'}</button>
              <button type="button" onClick={() => setStep(1)} className="min-h-11 rounded-xl bg-brand px-5 py-2.5 text-xs font-bold text-white">{en ? 'Set up permissions' : 'ظبط الأذونات'}</button></>
            : step === 1
            ? <button type="button" onClick={() => setStep(2)} className="min-h-11 rounded-xl bg-brand px-5 py-2.5 text-xs font-bold text-white">{en ? 'Next' : 'التالي'}</button>
            : <button type="button" onClick={() => onClose('start')} className="min-h-11 rounded-xl bg-brand px-5 py-2.5 text-xs font-bold text-white">{en ? "Let's start" : 'يلا نبدأ'}</button>}
        </div>
      </div>
    </div>
  )
}
