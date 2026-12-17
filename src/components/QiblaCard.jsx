import { useEffect, useMemo, useRef, useState } from 'react'
import { Compass } from 'lucide-react'
import { attachOrientationListeners, headingSample, qiblaCardState, qiblaPermissionPlan } from '../utils/qiblaCard.js'
import { declinationDeg } from '../utils/geomag.js'
import { PRAYER_CITY_COORDS } from '../utils/prayerCities'
import { haptic } from '../utils/haptics'
import { wt } from '../utils/worshipI18n.js'

// The card is a compass card, not a picture of one. Everything printed on the dial turns with the phone and
// the top mark stays still, so the mark is the direction the phone is pointing and the Kaaba on the rim is
// where the qibla is. The states below are the states the state machine returns: the card never invents one.
// No state ever shows a needle that is not backed by a heading the device reported in the last four seconds.
// The four directions, spelled out. Single letters do not work in Arabic here: شمال and شرق both begin with
// ش, so a two-letter rose reads as two norths, and there is no conventional single letter for east at all.
// A compass is the one place where a label may not be ambiguous, so the words are printed in full.
const CARDINALS = [[0, 'شمال'], [90, 'شرق'], [180, 'جنوب'], [270, 'غرب']]
const ALIGNED_WITHIN = 3 // degrees: close enough to call it aligned
const R = 92
const C = 100

function dialMarks() {
  const marks = []
  for (let d = 0; d < 360; d += 5) {
    const major = d % 30 === 0
    const mid = d % 10 === 0
    const a = (d * Math.PI) / 180
    const r1 = R - (major ? 13 : mid ? 8 : 4)
    const sin = Math.sin(a)
    const cos = Math.cos(a)
    marks.push(<line key={d} x1={C + r1 * sin} y1={C - r1 * cos} x2={C + (R - 1) * sin} y2={C - (R - 1) * cos}
      stroke="currentColor" strokeOpacity={major ? 0.85 : mid ? 0.45 : 0.22}
      strokeWidth={major ? 2 : 1.1} strokeLinecap="round" />)
  }
  return marks
}

// The numbers sit outside the ring, in the margin, on their own rotating layer: the needle sweeps the
// inside of the dial at every bearing, so a number inside the ring is a number the needle will cross.
// The four cardinals stay inside, where they are read as words against the ticks.
const NUM_C = 124
const NUM_R = 118

function dialNumbers() {
  const out = []
  for (let d = 0; d < 360; d += 30) {
    if (d % 90 === 0) continue // the four cardinals stand there instead
    const a = (d * Math.PI) / 180
    const r = NUM_R
    const x = NUM_C + r * Math.sin(a)
    const y = NUM_C - r * Math.cos(a)
    // printed radially, like a real compass rose: each number's top points at the centre and the card's
    // rotation carries them. Flipping the bottom half would make numbers jump as the card turns past them.
    const turn = d
    out.push(<text key={d} x={x} y={y} transform={`rotate(${turn} ${x} ${y})`} textAnchor="middle" dominantBaseline="central"
      fontSize="8" fontWeight="700" fill="currentColor" fillOpacity="0.5" style={{ fontVariantNumeric: 'tabular-nums' }}>{d}</text>)
  }
  return out
}

// The words are counter-rotated against the card so they stay level on the screen at every heading: a
// direction word that turns upside down as the phone turns is a word the reader has to solve, and these four
// are the only labels on the dial that are read as words rather than as angles.
function dialCardinals(shown) {
  return CARDINALS.map(([d, label]) => {
    const a = (d * Math.PI) / 180
    const r = R - 24
    const x = C + r * Math.sin(a)
    const y = C - r * Math.cos(a)
    return <text key={d} x={x} y={y} transform={`rotate(${-shown} ${x} ${y})`} textAnchor="middle" dominantBaseline="central"
      fontSize="9" fontWeight="700" fill="currentColor" fillOpacity={d === 0 ? 1 : 0.75}>{wt(label)}</text>
  })
}

// A short, signed instruction. Turning right is clockwise on this card, so a positive difference means the
// person should turn right and the sentence says so in the same words the dial shows. Only the live state gets
// this line: every other state already says what is true in the sentence below, and two lines saying the same
// thing is how the card contradicted itself before.
function turnWords(diff, en) {
  const n = Math.round(Math.abs(diff))
  if (n <= ALIGNED_WITHIN) return en ? 'Hold still: the qibla is straight ahead.' : wt("ثبّت الموبايل، القبلة قدامك.")
  if (n <= 12) return en ? `A little ${diff > 0 ? 'right' : 'left'}: ${n}°.` : wt("قرّب شوية {dir} {n}°.", {dir: (diff > 0 ? wt("يمين") : wt("شمال")), n: (n)})
  return en ? `Turn ${diff > 0 ? 'right' : 'left'} about ${n}°.` : wt("لفّ {dir} حوالي {n}°.", {dir: (diff > 0 ? wt("يمين") : wt("شمال")), n: (n)})
}

const CHIP = {
  live: [wt("بتدوّر"), 'Turning'],
  rough: [wt("مش دقيقة"), 'Rough'],
  calibrate: [wt("بتتضبط"), 'Calibrating'],
  permission: [wt("محتاجة ضغطة"), 'One tap needed'],
  denied: [wt("الصلاحية مقفولة"), 'Permission off'],
  'no-sensor': [wt("بدون حساس"), 'No sensor'],
  silent: [wt("مفيش قراءة"), 'No reading'],
  stalled: [wt("وقفت"), 'Stopped']
}

export default function QiblaCard({ coordTag = '', city = '', country = '', lang = 'ar' }) {
  // The times API does not send a coordinate tag for every place, and the card used to render nothing at all
  // for any place without one, even though the app already holds the coordinates of the city the person picked.
  // A place named by a tag always wins; the city is the fallback, and only inside Egypt where the table is.
  const cityCoords = country === 'EG' ? PRAYER_CITY_COORDS[city] : null
  const placeTag = coordTag || (Array.isArray(cityCoords) ? `${cityCoords[0]},${cityCoords[1]}` : '')
  const en = lang === 'en'
  const enableLabel = en ? 'Turn the compass on' : wt("فعّل البوصلة")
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

  // The card turns along the shortest arc and settles: the shown angle is a running total of small signed
  // steps, so 350° to 10° goes 20° forward instead of 340° backwards.
  // The card turns by minus the heading: face north and the card is square, face east and north slides a
  // quarter turn to the left. A card feature printed at bearing b therefore lands at b - heading on screen,
  // which is what puts the Kaaba under the top mark when the phone is actually pointed at it.
  const shownRef = useRef({ raw: null, total: 0 })
  const [shown, setShown] = useState(0)
  const rawRotation = state.ok && state.mode === 'needle' && state.trueHeading != null
    ? ((-state.trueHeading % 360) + 360) % 360
    : null
  useEffect(() => {
    if (rawRotation == null) { shownRef.current = { raw: null, total: shownRef.current.total }; return }
    const prev = shownRef.current
    const step = prev.raw == null ? 0 : ((rawRotation - prev.raw + 540) % 360) - 180
    const total = prev.raw == null ? rawRotation : prev.total + step
    shownRef.current = { raw: rawRotation, total }
    setShown(total)
  }, [rawRotation])

  const diff = state.ok && state.mode === 'needle' ? ((state.bearing - state.trueHeading + 540) % 360) - 180 : null
  const aligned = diff != null && Math.abs(diff) <= ALIGNED_WITHIN
  const wasAligned = useRef(false)
  useEffect(() => {
    if (aligned && !wasAligned.current) haptic(12)
    wasAligned.current = aligned
  }, [aligned])

  if (!state.ok) return null

  const calibrating = state.reason === 'calibrate'
  const rough = state.reason === 'rough'
  const live = state.mode === 'needle'
  // The state's own sentence ends with "turn the phone until the arrow points up", which is the same advice the
  // instruction line gives, more precisely. So while the heading is live only the first clause of the sentence
  // stays: the bearing and whether north is true or magnetic, which is the part the drawing cannot say. Every
  // other state keeps its whole sentence, because there the sentence is the only thing that speaks.
  const fullReason = en ? state.sentenceEn : state.sentenceAr
  const reason = live ? String(fullReason).split(/\.\s/)[0] + '.' : fullReason
  const instruction = live ? turnWords(diff, en) : null
  const ring = aligned ? 'border-mint' : 'border-line dark:border-night-line'
  const dialInk = calibrating ? 'text-slate-400 dark:text-slate-600' : 'text-nile dark:text-mint'
  const chip = aligned ? [wt("مظبوطة"), 'Aligned'] : CHIP[state.reason] || CHIP.live

  return <section data-testid="qibla-card" className="rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2 space-y-3">
    <div className="flex items-center justify-between gap-2">
      <h3 className="flex items-center gap-2 text-sm font-extrabold text-nile dark:text-white">
        <Compass size={16} aria-hidden="true" className="text-brand dark:text-mint" />
        {en ? 'Qibla' : wt("القبلة")}
      </h3>
      <span data-testid="qibla-state" className={'rounded-full border px-2 py-0.5 text-xs font-bold ' + (aligned
        ? 'border-mint/60 bg-mint/10 text-brand dark:text-mint'
        : calibrating || rough ? 'border-amber-300/70 bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-300'
          : 'border-line text-slate-500 dark:border-night-line dark:text-slate-400')}>
        {en ? chip[1] : chip[0]}
      </span>
    </div>

    <div className="relative mx-auto grid h-56 w-56 place-items-center">
      {/* the mark that stays still: where the phone is pointing */}
      <span aria-hidden="true" className={'absolute left-1/2 top-0 z-10 -ml-[7px] h-0 w-0 border-x-[7px] border-t-[10px] border-x-transparent ' + (aligned ? 'border-t-mint' : 'border-t-nile dark:border-t-white')} />
      <div className={'absolute inset-0 rounded-full border ' + ring + (aligned ? ' shadow-[0_0_0_6px_rgba(94,234,212,0.16)]' : '')} />
      {/* the numbers ride in the margin outside the ring, turning with the rose and never under the needle */}
      <div data-testid="qibla-dial-numbers" aria-hidden="true" className={'absolute -inset-3 ' + dialInk}
        style={{ transform: `rotate(${shown}deg)`, transition: 'transform 160ms linear' }}>
        <svg viewBox="0 0 248 248" className="h-full w-full">
          {dialNumbers()}
        </svg>
      </div>
      <div data-testid="qibla-dial" className={'absolute inset-0 ' + dialInk + (calibrating ? ' opacity-45' : '')}
        style={{ transform: `rotate(${shown}deg)`, transition: 'transform 160ms linear', willChange: 'transform' }}>
        <svg viewBox="0 0 200 200" className="h-full w-full" aria-hidden="true">
          {dialMarks()}
          {dialCardinals(shown)}
          {/* the Kaaba sits just inside the rim at the qibla bearing, so turning the phone walks it round to
              the top mark; inside the rim because the mark above it would otherwise cover it at the moment it
              matters most */}
          <g data-testid="qibla-kaaba" transform={`translate(${C + (R - 9) * Math.sin((state.bearing * Math.PI) / 180)} ${C - (R - 9) * Math.cos((state.bearing * Math.PI) / 180)}) rotate(${state.bearing})`}>
            <rect x="-8" y="-9" width="16" height="18" rx="3" fill="#15130c" stroke="#f4b942" strokeWidth="2" />
            <rect x="-8" y="-3.5" width="16" height="3" fill="#f4b942" />
            <path d="M-3.5 9 V3.5 a3.5 3.5 0 0 1 7 0 V9" fill="#f4b942" fillOpacity="0.6" />
          </g>
        </svg>
      </div>

      {/* the needle: a line from the middle to the Kaaba, drawn only while the heading is live */}
      {live && !calibrating && (
        <div data-testid="qibla-needle" aria-hidden="true" className="absolute inset-0"
          style={{ transform: `rotate(${shown}deg)`, transition: 'transform 160ms linear', willChange: 'transform' }}>
          <svg viewBox="0 0 200 200" className="h-full w-full">
            <line x1={C} y1={C} x2={C + (R - 26) * Math.sin((state.bearing * Math.PI) / 180)} y2={C - (R - 26) * Math.cos((state.bearing * Math.PI) / 180)}
              stroke={aligned ? '#5eead4' : '#f4b942'} strokeWidth="2.5" strokeLinecap="round" />
            <circle cx={C} cy={C} r="4" fill="#0b1f23" stroke={aligned ? '#5eead4' : '#f4b942'} strokeWidth="2" />
          </svg>
        </div>
      )}
      {!live && !calibrating && (
        <svg data-testid="qibla-bearing-line" viewBox="0 0 200 200" aria-hidden="true" className="absolute inset-0 h-full w-full opacity-70">
          <line x1={C} y1={C} x2={C + (R - 26) * Math.sin((state.bearing * Math.PI) / 180)} y2={C - (R - 26) * Math.cos((state.bearing * Math.PI) / 180)}
            stroke="#f4b942" strokeWidth="2" strokeLinecap="round" strokeDasharray="2 7" />
          <circle cx={C} cy={C} r="4" fill="none" stroke="#f4b942" strokeWidth="2" />
        </svg>
      )}
      {calibrating && (
        <svg viewBox="0 0 200 200" aria-hidden="true" className="absolute inset-0 h-full w-full">
          <path d="M100 100 C130 78 140 112 100 100 C60 88 70 122 100 100" fill="none" stroke="#f4b942" strokeWidth="3"
            strokeLinecap="round" strokeDasharray="9 7" />
        </svg>
      )}
    </div>

    <div className="text-center">
      {/* leading-none put a 36px glyph in a 36px line box, so the degree sign sat on the edge of its
          row and read as cut on the narrowest screen. A real line height and a pixel of padding keep
          the whole number inside its box at every width. */}
      <p data-testid="qibla-angle" className="py-0.5 text-4xl font-extrabold leading-[1.15] text-brand dark:text-mint" dir="ltr">{state.bearing}°</p>
      <p className="mt-1 text-xs font-bold text-slate-600 dark:text-slate-300">
        {live && state.trueHeading != null
          ? <span>{en ? 'You are facing ' : wt("اتجاهك ")}<span dir="ltr" className="tabular-nums">{Math.round(state.trueHeading)}°</span></span>
          : <span>{en ? 'Heading unavailable' : wt("اتجاهك مش متاح")}</span>}
      </p>
      <p data-testid="qibla-distance" className="mt-0.5 text-xs font-bold text-slate-500 dark:text-slate-400">
        {String(state.distanceKm ?? '').replace(/\B(?=(\d{3})+(?!\d))/g, ',')} {en ? 'km to the Kaaba' : wt("كم للكعبة")}
      </p>
    </div>

    {instruction &&
      <p data-testid="qibla-instruction" className={'text-center text-sm font-extrabold ' + (aligned ? 'text-brand dark:text-mint' : 'text-nile dark:text-white')}>{instruction}</p>}
    <p data-testid="qibla-reason" className="text-xs leading-6 text-slate-600 dark:text-slate-300">{reason}</p>

    {state.action === 'enable' &&
      <button type="button" onClick={enableCompass} data-testid="qibla-enable" className="w-full rounded-2xl bg-brand px-4 py-2 text-sm font-extrabold text-white dark:bg-mint dark:text-night">
        {enableLabel}
      </button>}
    {state.action === 'retry' &&
      <button type="button" onClick={retryCompass} data-testid="qibla-retry" className="w-full rounded-2xl bg-brand px-4 py-2 text-sm font-extrabold text-white dark:bg-mint dark:text-night">
        {en ? 'Try again' : wt("جرّب تاني")}
      </button>}
  </section>
}
