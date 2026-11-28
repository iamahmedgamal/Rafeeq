import { useEffect, useRef, useState } from 'react'
import { Compass, LocateFixed } from 'lucide-react'
import { calcQiblaAngle } from '../utils/worshipHelpers'
import { getCurrentCoords } from '../utils/location'
import { haptic } from '../utils/haptics'

// Cairo is used only if the user declines location; the card says so.
const CAIRO = { lat: 30.0444, lng: 31.2357 }
const norm = d => ((d % 360) + 360) % 360

export default function QiblaCard({ lang = 'ar' }) {
  const en = lang === 'en'
  const [pos, setPos] = useState(null)
  const [approx, setApprox] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [heading, setHeading] = useState(null)
  const [sensor, setSensor] = useState('idle')
  const aligned = useRef(false)

  const q = pos ? calcQiblaAngle(pos.lat, pos.lng) : null

  const locate = async () => {
    setBusy(true); setErr('')
    const r = await getCurrentCoords()
    if (r.ok) { setPos({ lat: r.lat, lng: r.lng }); setApprox(false) }
    else { setPos(CAIRO); setApprox(true); setErr(r.error || '') }
    setBusy(false)
  }

  // Compass heading from the device sensor. No permission prompt is made: on browsers that gate
  // the sensor behind a prompt (iOS) the card stays on the fixed bearing instead.
  useEffect(() => {
    if (!pos || typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) { if (pos) setSensor('none'); return }
    const gated = typeof window.DeviceOrientationEvent.requestPermission === 'function'
    if (gated) { setSensor('none'); return }
    let got = false
    const onOri = e => {
      let h = null
      if (typeof e.webkitCompassHeading === 'number') h = e.webkitCompassHeading
      else if (e.absolute === true && typeof e.alpha === 'number') h = norm(360 - e.alpha)
      if (h == null || Number.isNaN(h)) return
      got = true; setSensor('live'); setHeading(h)
    }
    window.addEventListener('deviceorientationabsolute', onOri, true)
    window.addEventListener('deviceorientation', onOri, true)
    const t = setTimeout(() => { if (!got) setSensor('none') }, 2500)
    return () => { clearTimeout(t); window.removeEventListener('deviceorientationabsolute', onOri, true); window.removeEventListener('deviceorientation', onOri, true) }
  }, [pos])

  const live = sensor === 'live' && heading != null
  const diff = live && q ? Math.abs(((q.degrees - heading + 540) % 360) - 180) : null
  const ok = diff != null && diff <= 5
  useEffect(() => { if (ok && !aligned.current) haptic(12); aligned.current = ok }, [ok])
  const rot = live ? -heading : 0

  return <div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2" data-testid="qibla-card">
    <div className="flex items-center justify-between gap-2">
      <p className="flex items-center gap-1.5 text-sm font-extrabold text-nile dark:text-white"><Compass size={16} className="text-brand" aria-hidden="true"/>{en ? 'Qibla direction' : 'اتجاه القبلة'}</p>
      {pos && <button type="button" onClick={locate} disabled={busy} className="rf-press inline-flex min-h-9 items-center gap-1 rounded-full bg-mint-wash px-3 text-[11px] font-bold text-brand disabled:opacity-60 dark:bg-brand/15 dark:text-mint"><LocateFixed size={13} aria-hidden="true"/>{en ? 'Update' : 'حدّث موقعي'}</button>}
    </div>
    {!pos && <div className="mt-3 space-y-3 text-center">
      <p className="text-xs leading-6 text-slate-600 dark:text-slate-300">{en ? 'Find the Qibla from where you are now. Location is used on this device only.' : 'اعرف اتجاه القبلة من مكانك دلوقتي. الموقع بيتستخدم على جهازك بس.'}</p>
      <button type="button" onClick={locate} disabled={busy} className="rf-press inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-brand px-5 text-xs font-bold text-white disabled:opacity-60"><LocateFixed size={15} aria-hidden="true"/>{busy ? (en ? 'Locating...' : 'بنحدد موقعك...') : (en ? 'Show Qibla' : 'وريني القبلة')}</button>
    </div>}
    {pos && q && <div className="mt-3 flex flex-col items-center gap-3">
      <div className={'relative h-52 w-52 rounded-full border-2 transition-colors ' + (ok ? 'border-emerald bg-emerald/10' : 'border-line bg-paper dark:border-night-line dark:bg-night')} role="img" aria-label={(en ? 'Qibla is ' : 'القبلة ') + q.degrees + '° ' + q.dirLabel}>
        <div className="absolute inset-0 transition-transform duration-150 ease-out" style={{ transform: `rotate(${rot}deg)` }}>
          <span className="absolute left-1/2 top-1.5 -translate-x-1/2 text-[11px] font-extrabold text-coral">N</span>
          <span className="absolute bottom-1.5 left-1/2 -translate-x-1/2 text-[11px] font-bold text-slate-400">S</span>
          <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[11px] font-bold text-slate-400">E</span>
          <span className="absolute left-2 top-1/2 -translate-y-1/2 text-[11px] font-bold text-slate-400">W</span>
          <div className="absolute inset-0" style={{ transform: `rotate(${q.degrees}deg)` }}>
            <div className="absolute left-1/2 top-6 h-[calc(50%-1.5rem)] w-1 -translate-x-1/2 rounded-full bg-brand"/>
            <div className="absolute left-1/2 top-3 grid h-6 w-6 -translate-x-1/2 place-items-center rounded-full bg-brand text-[11px] font-extrabold text-white shadow-sm">ك</div>
          </div>
        </div>
        <div className="absolute left-1/2 top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-nile dark:bg-white"/>
      </div>
      <p className="rf-num text-lg font-extrabold text-nile dark:text-white"><span dir="ltr">{q.degrees}°</span> <span className="text-sm font-bold text-slate-500 dark:text-slate-300">{q.dirLabel}</span></p>
      <p className={'text-center text-[11px] leading-5 ' + (ok ? 'font-bold text-brand dark:text-mint' : 'text-slate-500 dark:text-slate-400')} aria-live="polite">
        {ok ? (en ? 'You are facing the Qibla' : 'إنت دلوقتي ناحية القبلة')
          : live ? (en ? 'Turn until the Kaaba mark points up' : 'لف الموبايل لحد ما علامة الكعبة تبقى فوق')
          : sensor === 'idle' ? (en ? 'Reading the compass...' : 'بنقرا البوصلة...')
          : (en ? 'No compass sensor here. Face north and turn to this bearing, using any compass or the sun.' : 'مفيش حساس بوصلة هنا. الزاوية دي من الشمال باتجاه عقارب الساعة، استخدم أي بوصلة.')}
      </p>
      {approx && <p className="rounded-xl bg-amber-50 px-3 py-2 text-center text-[11px] font-semibold leading-5 text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">{en ? 'Using Cairo as your location. Allow location for an exact bearing.' : 'بنحسب من القاهرة لأن الموقع مش متاح. اسمح بالموقع عشان الاتجاه يبقى مظبوط.'}</p>}
      {err && !approx && <p className="text-[11px] text-slate-500">{err}</p>}
      <p className="text-center text-[10px] leading-4 text-slate-400">{en ? 'Keep the phone flat and away from metal or magnets.' : 'امسك الموبايل مستوي وبعيد عن المعادن والمغناطيس.'}</p>
    </div>}
  </div>
}
