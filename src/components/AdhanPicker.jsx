import { useEffect, useMemo, useRef, useState } from 'react'
import { Volume2, Square, Check, Loader2 } from 'lucide-react'
import {
  ADHAN_NONE, ADHAN_SOUNDS, adhanSoundAppliesTo, adhanSoundById, adhanSoundUrl,
  previewAdhanSound, stopAdhanPreview
} from '../utils/notificationPrefs.js'
import { adhanBridgeAvailable, downloadAdhanSound, previewAdhanNatively, refreshAdhanCapability, stopNativeAdhanPreview } from '../utils/adhanPlan.js'

// The adhan picker.
//
// One recording for every prayer, or a different one for each. A recording that is bundled in the app plays from
// the app's own files; one that is not is fetched the first time it is chosen. Either way the preview is cut to a
// few seconds with a stop control, because these are recordings of two to three minutes and nobody auditions an
// adhan by sitting through it.
//
// The first row is the app's own voice announcement, which stays the default: an adhan is something a person opts
// into, not something an update switches on for them.
const PREVIEW_SECONDS = 10
const PRAYERS = [['Fajr', 'الفجر', 'Fajr'], ['Dhuhr', 'الظهر', 'Dhuhr'], ['Asr', 'العصر', 'Asr'], ['Maghrib', 'المغرب', 'Maghrib'], ['Isha', 'العشاء', 'Isha']]

export default function AdhanPicker({ prefs, onChange, onMessage, lang = 'ar', probeUrls = true, sounds = ADHAN_SOUNDS }) {
  const en = lang === 'en'
  const [playing, setPlaying] = useState('')
  const [busy, setBusy] = useState('')
  const [missing, setMissing] = useState(() => new Set())
  // Android 12+ lets the person withhold the exact-alarm exemption, and without it the alarm can land an hour
  // late. The app keeps the ordinary notification for those prayers, so the choice still does something; this
  // says so instead of leaving the person wondering why a recording never plays.
  const [exact, setExact] = useState(true)
  const [perPrayer, setPerPrayer] = useState(() => Object.keys(prefs?.adhanPerPrayer || {}).length > 0)
  const alive = useRef(true)

  useEffect(() => () => { alive.current = false; stopAdhanPreview(); stopNativeAdhanPreview() }, [])

  useEffect(() => {
    if (!adhanBridgeAvailable()) return
    let live = true
    refreshAdhanCapability().then(ok => { if (live) setExact(ok) }).catch(() => {})
    return () => { live = false }
  }, [])

  // A recording listed but not present in the build is not offered: a row that cannot play is worse than no row.
  useEffect(() => {
    if (!probeUrls) return
    let cancelled = false
    ;(async () => {
      const gone = new Set()
      await Promise.all(sounds.filter(s => s.file).map(async sound => {
        try {
          const res = await fetch(adhanSoundUrl(sound), { method: 'HEAD' })
          if (!res.ok) gone.add(sound.id)
        } catch { gone.add(sound.id) }
      }))
      if (!cancelled && alive.current) setMissing(gone)
    })()
    return () => { cancelled = true }
  }, [probeUrls, sounds])

  const available = useMemo(() => sounds.filter(s => !missing.has(s.id)), [sounds, missing])
  const forAll = available.filter(s => s.prayers === 'all' && !s.afterOnly)
  const chosenAll = adhanSoundById(prefs?.adhanSound) || null
  const label = sound => (en && sound.labelEn ? sound.labelEn : sound.label)

  const stop = () => {
    stopAdhanPreview()
    stopNativeAdhanPreview()
    setPlaying('')
  }

  const play = async (sound) => {
    if (!sound) return
    if (playing === sound.id) { stop(); return }
    setBusy(sound.id)
    stopAdhanPreview()
    let result
    if (sound.file) {
      result = await previewAdhanSound('cairo_abdulbasit', 'voice', () => { if (alive.current) setPlaying('') }, 'Fajr', adhanSoundUrl(sound), PREVIEW_SECONDS)
      if (result?.ok) setPlaying(sound.id)
    } else {
      result = await previewAdhanNatively(sound, PREVIEW_SECONDS)
      if (result?.ok) {
        setPlaying(sound.id)
        setTimeout(() => { if (alive.current) setPlaying(current => (current === sound.id ? '' : current)) }, PREVIEW_SECONDS * 1000)
      }
    }
    if (alive.current) {
      setBusy('')
      if (!result?.ok && onMessage) onMessage(en ? 'The sound could not play. Check the phone volume.' : 'تعذر تشغيل الصوت، تأكد من رفع صوت الموبايل.')
    }
  }

  const choose = async (sound) => {
    const id = sound ? sound.id : ADHAN_NONE
    // A recording that is not in the app is fetched now, while the person is looking at it, and only kept when the
    // bytes match the catalogue.
    if (sound && !sound.file && sound.url) {
      setBusy(sound.id)
      const got = await downloadAdhanSound(sound)
      setBusy('')
      if (!got?.ok) {
        if (onMessage) onMessage(en ? 'The adhan could not be downloaded. Check the connection and try again.' : 'تعذر تحميل الأذان. اتأكد من الإنترنت وحاول تاني.')
        return
      }
    }
    onChange({ ...prefs, adhanSound: id })
  }

  const chooseFor = (prayerKey, id) => {
    const per = { ...(prefs?.adhanPerPrayer || {}) }
    if (id === 'inherit') delete per[prayerKey]
    else per[prayerKey] = id
    onChange({ ...prefs, adhanPerPrayer: per })
  }

  const row = (sound, { selected, onPick }) => (
    <div key={sound ? sound.id : 'none'} className="flex items-center gap-2 border-b border-line px-3 py-2 last:border-0 dark:border-night-line">
      <button type="button" onClick={onPick} className="flex min-w-0 flex-1 items-center gap-2 text-start">
        <span className={'grid h-5 w-5 shrink-0 place-items-center rounded-full border ' + (selected ? 'border-brand bg-brand text-white' : 'border-slate-300 dark:border-night-line')}>
          {selected ? <Check size={12} /> : null}
        </span>
        <span className="min-w-0">
          <span className="block truncate text-[13px] font-bold text-nile dark:text-white">{sound ? label(sound) : (en ? 'The current voice alert' : 'التنبيه الصوتي الحالي')}</span>
          <span className="block text-xs text-slate-500 dark:text-slate-400">
            {sound ? (en ? `${Math.round((sound.seconds || 0) / 60 * 10) / 10} min` : `${Math.round((sound.seconds || 0) / 60 * 10) / 10} دقيقة`) : (en ? 'A short clip naming the prayer — the default' : 'مقطع قصير باسم الصلاة — الافتراضي')}
          </span>
        </span>
      </button>
      {sound ? (
        <button
          type="button"
          onClick={() => play(sound)}
          aria-label={playing === sound.id ? (en ? `Stop the preview of ${label(sound)}` : `إيقاف معاينة ${label(sound)}`) : (en ? `Listen to ${label(sound)}` : `اسمع ${label(sound)}`)}
          className="flex shrink-0 items-center gap-1 rounded-lg bg-mint-wash px-2.5 py-1 text-xs font-bold text-brand dark:bg-brand/15 dark:text-mint"
        >
          {busy === sound.id ? <Loader2 size={13} className="animate-spin" /> : playing === sound.id ? <Square size={12} /> : <Volume2 size={13} />}
          {playing === sound.id ? (en ? 'Stop' : 'إيقاف') : (en ? 'Listen' : 'اسمع')}
        </button>
      ) : null}
    </div>
  )

  return (
    <div className="space-y-3">
      <div>
        <div className="mb-2 flex items-center justify-between">
          <p className="text-[12px] font-semibold text-slate-500">{en ? 'Adhan sound' : 'صوت الأذان'}</p>
          <span className="text-xs text-slate-500 dark:text-slate-400">{chosenAll ? (en ? 'A recorded adhan' : 'أذان مسجّل') : (en ? 'Current alert' : 'التنبيه الحالي')}</span>
        </div>
        <div className="overflow-hidden rounded-2xl border border-line dark:border-night-line">
          {row(null, { selected: !chosenAll, onPick: () => choose(null) })}
          {forAll.map(sound => row(sound, { selected: chosenAll?.id === sound.id, onPick: () => choose(sound) }))}
        </div>
        {exact ? null : (
          <p role="status" className="mt-2 rounded-lg bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
            {en ? 'Android is not allowing exact alarms, so the usual prayer alert arrives instead of the adhan. Allow alarms and reminders in Android settings.' : 'أندرويد مش سامح بالمنبهات الدقيقة، فهيوصلك تنبيه الصلاة العادي بدل الأذان. اسمح بالمنبهات والتذكيرات من إعدادات أندرويد.'}
          </p>
        )}
        {available.length === 0 ? (
          <p className="mt-2 rounded-lg bg-paper px-2.5 py-1.5 text-xs font-semibold text-slate-600 dark:bg-night dark:text-slate-300">
            {en ? 'No adhan recordings in this build. The current voice alert stays.' : 'مفيش تسجيلات أذان متاحة في النسخة دي. تقدر تفضل على التنبيه الصوتي الحالي.'}
          </p>
        ) : null}
      </div>

      <div>
        <p className="mb-2 text-[12px] font-semibold text-slate-500">{en ? 'Which prayers' : 'توزيع الصوت'}</p>
        <div className="flex gap-1 rounded-xl bg-paper p-0.5 dark:bg-night">
          {[['all', en ? 'Every prayer' : 'لكل الصلوات'], ['each', en ? 'A sound per prayer' : 'لكل صلاة على حدة']].map(([id, text]) => (
            <button
              key={id}
              type="button"
              onClick={() => setPerPrayer(id === 'each')}
              className={'flex-1 rounded-lg px-2.5 py-1.5 text-xs font-bold ' + ((perPrayer ? 'each' : 'all') === id ? 'bg-white text-brand shadow-sm dark:bg-night-2 dark:text-brand-light' : 'text-slate-500 dark:text-slate-400')}
            >
              {text}
            </button>
          ))}
        </div>
        {perPrayer ? (
          <div className="mt-2 overflow-hidden rounded-2xl border border-line dark:border-night-line">
            {PRAYERS.map(([key, ar, enName]) => {
              const own = (prefs?.adhanPerPrayer || {})[key] || 'inherit'
              const options = available.filter(s => adhanSoundAppliesTo(s, key))
              return (
                <div key={key} className="flex items-center justify-between gap-2 border-b border-line px-3 py-2 last:border-0 dark:border-night-line">
                  <span className="text-[13px] font-bold">{en ? enName : ar}</span>
                  <select
                    value={own}
                    onChange={e => chooseFor(key, e.target.value)}
                    aria-label={en ? `${enName} adhan` : `أذان صلاة ${ar}`}
                    className="max-w-[62%] rounded-xl border border-line bg-white px-2 py-1.5 text-xs font-bold text-nile dark:border-night-line dark:bg-night dark:text-white"
                  >
                    <option value="inherit">{en ? 'Same as all' : 'زي الكل'}</option>
                    <option value={ADHAN_NONE}>{en ? 'Current alert' : 'التنبيه الحالي'}</option>
                    {options.map(s => <option key={s.id} value={s.id}>{label(s)}</option>)}
                  </select>
                </div>
              )
            })}
          </div>
        ) : null}
      </div>

      <p className="rounded-2xl bg-paper px-3 py-2.5 text-xs leading-6 text-slate-600 dark:bg-night dark:text-slate-300">
        {en
          ? `The adhan plays from an audio service in the app: it shows in the notification shade and on the lock screen with a stop button. A preview is cut to ${PREVIEW_SECONDS} seconds.`
          : `الأذان بيشتغل من خدمة صوت في التطبيق، بيبان في شريط الإشعارات وعلى شاشة القفل وفيه زرار إيقاف. المعاينة بتتقص على ${PREVIEW_SECONDS} ثانية.`}
      </p>
    </div>
  )
}
