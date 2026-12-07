import { useEffect, useMemo, useRef, useState } from 'react'
import { Compass } from 'lucide-react'
import { attachOrientationListeners, headingSample, qiblaCardState, qiblaPermissionPlan } from '../utils/qiblaCard.js'
import { declinationDeg } from '../utils/geomag.js'
import { PRAYER_CITY_COORDS } from '../utils/prayerCities'

// The card draws the needle from the same bearing the sentence states. When the device reports no heading, or
// the permission is refused, or the heading goes stale, it draws no needle at all and says why: a still needle
// that is not pointing at the qibla is worse than no needle.
export default function QiblaCard({ coordTag = '', city = '', country = '', lang = 'ar' }) {
  // The times API does not send a coordinate tag for every place, and the card used to render nothing at all
  // for any place without one, even though the app already holds the coordinates of the city the person picked.
  // A place named by a tag always wins; the city is the fallback, and only inside Egypt where the table is.
  const cityCoords = country === 'EG' ? PRAYER_CITY_COORDS[city] : null
  const placeTag = coordTag || (Array.isArray(cityCoords) ? `${cityCoords[0]},${cityCoords[1]}` : '')
  const en = lang === 'en'
  const enableLabel = en ? 'Turn the compass on' : 'فعّل البوصلة'
  const [sample, setSample] = useState(null)
  const [permission, setPermission] = useState('unknown') // unknown | granted | denied | unsupported
  const [, tick] = useState(0)
  const timer = useRef(null)
  const attachRef = useRef(null)
  const detachRef = useRef(null)
  const permissionRef = useRef('unknown')

  // iOS only answers a motion-permission request that comes from a gesture, so the card does not ask on mount:
  // it works out what the device needs and waits for the button. Asking on mount would leave a refused request
  // looking like a permission the person switched off.
  const hasOrientationApi = typeof window !== 'undefined' && typeof window.DeviceOrientationEvent !== 'undefined'
  const needsGesture = hasOrientationApi && typeof window.DeviceOrientationEvent.requestPermission === 'function'

  useEffect(() => {
    let alive = true
    // The two events are told apart here, because headingSample has to know which frame it is being handed.
    const screenAngle = () => {
      const o = typeof window !== 'undefined' && window.screen && window.screen.orientation
      if (o && Number.isFinite(o.angle)) return o.angle
      return typeof window !== 'undefined' && Number.isFinite(window.orientation) ? window.orientation : 0
    }
    const read = (e, absolute) => setSample(prev => headingSample(prev, {
      absolute,
      alpha: e.alpha, beta: e.beta, gamma: e.gamma, screenAngle: screenAngle(),
      webkitCompassHeading: e.webkitCompassHeading, webkitCompassAccuracy: e.webkitCompassAccuracy, now: Date.now()
    }))
    const onAbsolute = e => read(e, true)
    const onRelative = e => read(e, false)
    // Kept reachable rather than cleared after the first attach: a sensor that goes quiet after the app came
    // back from the background has to be re-attached from a tap, and that tap has nothing else to call.
    const attach = () => {
      if (detachRef.current) detachRef.current()
      detachRef.current = attachOrientationListeners({ target: window, onAbsolute, onRelative })
      attachRef.current = attach
    }
    // iOS suspends orientation events while the app is in the background, so on the way back nothing would
    // re-attach and the last heading ages past the staleness window: the needle is gone until a remount. The
    // sample is dropped on the way out too, because a heading from before the app went away is not evidence now.
    const onVisible = () => {
      if (typeof document === 'undefined' || document.visibilityState !== 'visible') return
      setSample(null)
      if (permissionRef.current === 'granted') attach()
    }
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisible)
    const plan = qiblaPermissionPlan({ hasApi: hasOrientationApi, needsGesture })
    if (plan === 'unsupported') setPermission('unsupported')
    else if (plan === 'listen') { setPermission('granted'); attach() }
    else attachRef.current = attach // ask-on-tap: nothing is listened to until the person taps
    // A heading that stops arriving must stop drawing a needle, so the card re-renders once a second and the
    // staleness rule in qiblaCardState decides. Nothing here keeps the last heading alive.
    timer.current = setInterval(() => { if (alive) tick(n => n + 1) }, 1000)
    return () => {
      alive = false
      if (timer.current) clearInterval(timer.current)
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisible)
      if (detachRef.current) { detachRef.current(); detachRef.current = null }
      attachRef.current = null
    }
  }, [hasOrientationApi, needsGesture])

  useEffect(() => { permissionRef.current = permission }, [permission])
  // "Never started" and "stopped" are different facts and get different words, so the card has to remember
  // whether anything ever arrived. It is set once and never cleared, because a heading that arrived once is
  // evidence that the device can report one.
  const [everHeard, setEverHeard] = useState(false)
  useEffect(() => { if (sample && Number.isFinite(sample.heading)) setEverHeard(true) }, [sample])

  const enableCompass = async () => {
    try {
      const res = await window.DeviceOrientationEvent.requestPermission()
      if (res !== 'granted') { setPermission('denied'); return }
      setPermission('granted')
      if (attachRef.current) attachRef.current()
    } catch {
      setPermission('denied')
    }
  }

  // The declination is computed from the field model for the place the card is showing, once per place rather
  // than once per second. null means the model does not cover this date, and then the card names magnetic north
  // instead of pretending the correction happened.
  const declination = useMemo(() => {
    const m = String(placeTag || '').match(/^(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)$/)
    if (!m) return null
    const d = declinationDeg(Number(m[1]), Number(m[2]))
    return Number.isFinite(d) ? d : null
  }, [placeTag])

  // The action offered by the denied and stalled states. Where the platform only answers a gesture it is asked
  // again; everywhere else the listeners are attached again and the stale sample is dropped.
  const retryCompass = () => {
    setSample(null)
    if (needsGesture && permission !== 'granted') { enableCompass(); return }
    setPermission('granted')
    if (attachRef.current) attachRef.current()
  }

  const state = qiblaCardState({
    coordTag: placeTag,
    heading: permission === 'granted' && sample ? sample.heading : null,
    headingAt: permission === 'granted' && sample ? sample.at : null,
    declinationDeg: declination,
    awaitingTap: permission === 'unknown',
    headingQuality: sample ? sample.quality : 'good',
    permission,
    everHeard
  })
  if (!state.ok) return null
  const sentence = en ? state.sentenceEn : state.sentenceAr
  return <section data-testid="qibla-card" className="rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2 space-y-3">
    <h3 className="flex items-center gap-2 text-sm font-extrabold text-nile dark:text-white">
      <Compass size={16} aria-hidden="true" className="text-brand dark:text-mint" />
      {en ? 'Qibla' : 'القبلة'}
    </h3>
    {state.mode === 'needle'
      ? <div className="mx-auto grid h-40 w-40 place-items-center rounded-full border border-line dark:border-night-line">
          <div data-testid="qibla-needle" className="relative grid h-32 w-32 place-items-center rounded-full bg-paper dark:bg-night" style={{ transform: `rotate(${state.rotationDeg}deg)` }}>
            <span aria-hidden="true" className="absolute top-1 text-2xl leading-none text-brand dark:text-mint">↑</span>
          </div>
        </div>
      : <p data-testid="qibla-angle" className="text-center text-3xl font-extrabold text-brand dark:text-mint" dir="ltr">{state.bearing}°</p>}
    <p data-testid="qibla-distance" className="text-center text-xs font-bold text-slate-600 dark:text-slate-300">
      {String(state.distanceKm ?? '').replace(/\B(?=(\d{3})+(?!\d))/g, ',')} {en ? 'km to the Kaaba' : 'كم للكعبة'}
    </p>
    <p className="text-xs leading-6 text-slate-600 dark:text-slate-300">{sentence}</p>
    {state.action === 'enable' &&
      <button type="button" onClick={enableCompass} data-testid="qibla-enable" className="w-full rounded-2xl bg-brand px-4 py-2 text-sm font-extrabold text-white dark:bg-mint dark:text-night">
        {enableLabel}
      </button>}
    {state.action === 'retry' &&
      <button type="button" onClick={retryCompass} data-testid="qibla-retry" className="w-full rounded-2xl bg-brand px-4 py-2 text-sm font-extrabold text-white dark:bg-mint dark:text-night">
        {en ? 'Try again' : 'جرّب تاني'}
      </button>}
      </section>
}
