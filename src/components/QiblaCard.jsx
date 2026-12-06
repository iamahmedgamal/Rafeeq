import { useEffect, useMemo, useRef, useState } from 'react'
import { Compass } from 'lucide-react'
import { headingSample, qiblaCardState } from '../utils/qiblaCard.js'
import { declinationDeg } from '../utils/geomag.js'

// The card draws the needle from the same bearing the sentence states. When the device reports no heading, or
// the permission is refused, or the heading goes stale, it draws no needle at all and says why: a still needle
// that is not pointing at the qibla is worse than no needle.
export default function QiblaCard({ coordTag = '', lang = 'ar' }) {
  const en = lang === 'en'
  const [sample, setSample] = useState(null)
  const [permission, setPermission] = useState('unknown') // unknown | granted | denied | unsupported
  const [, tick] = useState(0)
  const timer = useRef(null)

  useEffect(() => {
    let alive = true
    // The two events are told apart here, because headingSample has to know which frame it is being handed.
    const onAbsolute = e => setSample(prev => headingSample(prev, {
      absolute: true, alpha: e.alpha, webkitCompassHeading: e.webkitCompassHeading, now: Date.now()
    }))
    const onRelative = e => setSample(prev => headingSample(prev, {
      absolute: false, alpha: e.alpha, webkitCompassHeading: e.webkitCompassHeading, now: Date.now()
    }))
    const start = async () => {
      if (typeof window === 'undefined' || typeof window.DeviceOrientationEvent === 'undefined') {
        if (alive) setPermission('unsupported')
        return
      }
      try {
        if (typeof window.DeviceOrientationEvent.requestPermission === 'function') {
          const res = await window.DeviceOrientationEvent.requestPermission()
          if (!alive) return
          if (res !== 'granted') { setPermission('denied'); return }
        }
        if (!alive) return
        setPermission('granted')
        window.addEventListener('deviceorientationabsolute', onAbsolute, true)
        window.addEventListener('deviceorientation', onRelative, true)
      } catch {
        if (alive) setPermission('denied')
      }
    }
    start()
    // A heading that stops arriving must stop drawing a needle, so the card re-renders once a second and the
    // staleness rule in qiblaCardState decides. Nothing here keeps the last heading alive.
    timer.current = setInterval(() => { if (alive) tick(n => n + 1) }, 1000)
    return () => {
      alive = false
      if (timer.current) clearInterval(timer.current)
      window.removeEventListener('deviceorientationabsolute', onAbsolute, true)
      window.removeEventListener('deviceorientation', onRelative, true)
    }
  }, [])

  // The declination is computed from the field model for the place the card is showing, once per place rather
  // than once per second. null means the model does not cover this date, and then the card names magnetic north
  // instead of pretending the correction happened.
  const declination = useMemo(() => {
    const m = String(coordTag || '').match(/^(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)$/)
    if (!m) return null
    const d = declinationDeg(Number(m[1]), Number(m[2]))
    return Number.isFinite(d) ? d : null
  }, [coordTag])

  const state = qiblaCardState({
    coordTag,
    heading: permission === 'granted' && sample ? sample.heading : null,
    headingAt: permission === 'granted' && sample ? sample.at : null,
    declinationDeg: declination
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
    <p className="text-xs leading-6 text-slate-600 dark:text-slate-300">{sentence}</p>
    {state.mode === 'no-heading' && permission === 'denied' &&
      <p className="text-[11px] leading-5 text-amber-700 dark:text-amber-300">{en ? 'Compass permission is off for this app.' : 'صلاحية البوصلة مقفولة للتطبيق.'}</p>}
  </section>
}
