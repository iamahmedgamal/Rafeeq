import { calcQiblaAngle } from './worshipHelpers.js'

// One calculation drives both the needle and the sentence, so the arrow and the words can never disagree.
// No heading means no needle, always: not a still one, not a spinning one, and not the last heading the
// device happened to report before it stopped. A heading older than staleMs counts as no heading.
export function qiblaCardState({ coordTag = '', heading = null, headingAt = null, now = Date.now(), staleMs = 4000 } = {}) {
  const m = String(coordTag || '').match(/^(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)$/)
  const lat = m ? Number(m[1]) : NaN
  const lng = m ? Number(m[2]) : NaN
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return { ok: false, mode: 'no-place' }
  const { degrees, dirLabel } = calcQiblaAngle(lat, lng)
  const fresh = Number.isFinite(heading) && (headingAt === null || (Number.isFinite(headingAt) && now - headingAt <= staleMs))
  return {
    ok: true,
    bearing: degrees,
    dirLabel,
    mode: fresh ? 'needle' : 'no-heading',
    rotationDeg: fresh ? ((degrees - heading) % 360 + 360) % 360 : null,
    sentenceAr: fresh
      ? `القبلة على ${degrees}° من الشمال، يعني ناحية ${dirLabel}. لفّ الموبايل لحد ما السهم يطلع لفوق.`
      : `القبلة على ${degrees}° من الشمال، يعني ناحية ${dirLabel}. جهازك مش بيبعت اتجاه، فمفيش سهم بيتحرك هنا.`,
    sentenceEn: fresh
      ? `The qibla is ${degrees} degrees from north. Turn the phone until the arrow points up.`
      : `The qibla is ${degrees} degrees from north. This device does not report a heading, so there is no moving needle here.`
  }
}
