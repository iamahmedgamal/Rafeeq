import { calcQiblaAngle } from './worshipHelpers.js'

// One calculation drives both the needle and the sentence, so the arrow and the words can never disagree.
// No heading means no needle, always: not a still one, not a spinning one, and not the last heading the
// device happened to report before it stopped. A heading older than staleMs counts as no heading.
export function qiblaCardState({ coordTag = '', heading = null, headingAt = null, now = Date.now(), staleMs = 4000, declinationDeg = 0 } = {}) {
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
      : `القبلة على ${degrees}° ${northWordsAr}، يعني ناحية ${dirLabel}. جهازك مش بيبعت اتجاه، فمفيش سهم بيتحرك هنا.`,
    sentenceEn: fresh
      ? `The qibla is ${degrees} degrees ${northRef === 'true' ? 'from north' : 'from magnetic north'}. Turn the phone until the arrow points up.`
      : `The qibla is ${degrees} degrees ${northRef === 'true' ? 'from north' : 'from magnetic north'}. This device does not report a heading, so there is no moving needle here.`
  }
}
