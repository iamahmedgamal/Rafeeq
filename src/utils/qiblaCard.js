import { calcQiblaAngle } from './worshipHelpers.js'

const norm360 = (v) => ((v % 360) + 360) % 360

// What the card has to do before it can listen: nothing on a device with no orientation API, a plain listen
// where the platform grants it on mount, and a tap where the platform only answers a gesture (iOS). Asking
// from the mount effect on iOS is refused, and a refusal looks the same as a permission the person turned off.
export function qiblaPermissionPlan({ hasApi = false, needsGesture = false } = {}) {
  if (!hasApi) return 'unsupported'
  return needsGesture ? 'ask-on-tap' : 'listen'
}

// A device can report two kinds of heading. deviceorientation is relative to whatever frame the sensor picked up
// when it started and it drifts; deviceorientationabsolute is referenced to the field. Feeding both into one
// handler makes the last event win, so the frame can change between two readings a second apart. Once an absolute
// heading has arrived it holds the frame, and a relative event no longer moves it. iOS has no absolute event but
// its webkitCompassHeading is field-referenced, so it counts as absolute.
export function headingSample(prev, ev) {
  if (!ev) return prev
  const ios = Number.isFinite(ev.webkitCompassHeading)
  const absolute = ios || ev.absolute === true
  const heading = ios ? norm360(ev.webkitCompassHeading)
    : (Number.isFinite(ev.alpha) ? norm360(360 - ev.alpha) : null)
  if (heading === null) return prev
  if (!absolute && prev && prev.source === 'absolute') return prev
  return { heading, source: absolute ? 'absolute' : 'relative', at: Number.isFinite(ev.now) ? ev.now : null }
}

// One calculation drives both the needle and the sentence, so the arrow and the words can never disagree.
// No heading means no needle, always: not a still one, not a spinning one, and not the last heading the
// device happened to report before it stopped. A heading older than staleMs counts as no heading.
export function qiblaCardState({ coordTag = '', heading = null, headingAt = null, now = Date.now(), staleMs = 4000, declinationDeg = 0, awaitingTap = false } = {}) {
  const m = String(coordTag || '').match(/^(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)$/)
  const lat = m ? Number(m[1]) : NaN
  const lng = m ? Number(m[2]) : NaN
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return { ok: false, mode: 'no-place' }
  const { degrees, dirLabel } = calcQiblaAngle(lat, lng)
  const fresh = Number.isFinite(heading) && (headingAt === null || (Number.isFinite(headingAt) && now - headingAt <= staleMs))
  // A compass sensor reports a magnetic heading. The bearing above is a true-north bearing. Subtracting one from
  // the other without the declination mixes two references and tilts every reading by the local declination.
  // When the declination is not known the card does not guess: it keeps the raw heading and says which north it
  // is using.
  const knownDeclination = Number.isFinite(declinationDeg)
  const declination = knownDeclination ? declinationDeg : 0
  const northRef = knownDeclination ? 'true' : 'magnetic'
  const trueHeading = fresh ? ((heading + declination) % 360 + 360) % 360 : null
  const northWordsAr = northRef === 'true' ? 'من الشمال' : 'من الشمال المغناطيسي'
  return {
    ok: true,
    bearing: degrees,
    dirLabel,
    mode: fresh ? 'needle' : 'no-heading',
    trueHeading,
    northRef,
    rotationDeg: fresh ? ((degrees - trueHeading) % 360 + 360) % 360 : null,
    sentenceAr: fresh
      ? `القبلة على ${degrees}° ${northWordsAr}، يعني ناحية ${dirLabel}. لفّ الموبايل لحد ما السهم يطلع لفوق.`
      : awaitingTap
        ? `القبلة على ${degrees}° ${northWordsAr}، يعني ناحية ${dirLabel}. دوس «فعّل البوصلة» عشان يظهر السهم.`
        : `القبلة على ${degrees}° ${northWordsAr}، يعني ناحية ${dirLabel}. جهازك مش بيبعت اتجاه، فمفيش سهم بيتحرك هنا.`,
    sentenceEn: fresh
      ? `The qibla is ${degrees} degrees ${northRef === 'true' ? 'from north' : 'from magnetic north'}. Turn the phone until the arrow points up.`
      : awaitingTap
        ? `The qibla is ${degrees} degrees ${northRef === 'true' ? 'from north' : 'from magnetic north'}. Turn the compass on to show the arrow.`
        : `The qibla is ${degrees} degrees ${northRef === 'true' ? 'from north' : 'from magnetic north'}. This device does not report a heading, so there is no moving needle here.`
  }
}
