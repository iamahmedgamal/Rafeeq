import { calcQiblaAngle } from './worshipHelpers.js'
import { wt } from './worshipI18n.js'

const norm360 = (v) => ((v % 360) + 360) % 360

// The Kaaba, the same point calcQiblaAngle uses for the bearing, so the arrow and the distance describe one
// destination.
const KAABA = { lat: 21.4225, lng: 39.8262 }

// Great-circle distance on the mean earth radius, in whole kilometres. The card says how far the Kaaba is, not
// only which way it lies.
export function distanceToKaabaKm(lat, lng) {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null
  const r = (d) => d * Math.PI / 180
  const dLat = r(KAABA.lat - lat), dLng = r(KAABA.lng - lng)
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(r(lat)) * Math.cos(r(KAABA.lat)) * Math.sin(dLng / 2) ** 2
  return Math.round(6371.0088 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)))
}

// What the card has to do before it can listen: nothing on a device with no orientation API, a plain listen
// where the platform grants it on mount, and a tap where the platform only answers a gesture (iOS). Asking
// from the mount effect on iOS is refused, and a refusal looks the same as a permission the person turned off.
// The heading of what the person is actually pointing. alpha alone is the rotation of the device frame about the
// vertical: that is the direction the screen's top points only while the phone lies flat and upright, so a
// landscape screen is 90 degrees out and a phone held upright with any roll is read from the wrong axis. The
// rotation matrix below turns the device frame into the earth frame (x east, y north, z up, W3C device
// orientation order Z-X'-Y''), then takes the horizontal projection of the screen's up axis and of the back of
// the phone, and uses whichever of the two is actually horizontal.
export function headingFromOrientation({ alpha, beta = 0, gamma = 0, screenAngle = 0 } = {}) {
  if (!Number.isFinite(alpha)) return null
  const a = alpha * Math.PI / 180, b = (beta || 0) * Math.PI / 180, g = (gamma || 0) * Math.PI / 180
  const sa = (screenAngle || 0) * Math.PI / 180
  const ca = Math.cos(a), sn = Math.sin(a)
  const cb = Math.cos(b), sb = Math.sin(b)
  const cg = Math.cos(g), sg = Math.sin(g)
  // R = Rz(a) Rx(b) Ry(g)
  const R = [
    [ca * cg - sn * sb * sg, -sn * cb, ca * sg + sn * sb * cg],
    [sn * cg + ca * sb * sg, ca * cb, sn * sg - ca * sb * cg],
    [-cb * sg, sb, cb * cg]
  ]
  const apply = (v) => [
    R[0][0] * v[0] + R[0][1] * v[1] + R[0][2] * v[2],
    R[1][0] * v[0] + R[1][1] * v[1] + R[1][2] * v[2],
    R[2][0] * v[0] + R[2][1] * v[1] + R[2][2] * v[2]
  ]
  const upScreen = apply([-Math.sin(sa), Math.cos(sa), 0]) // the screen's up axis, in device coordinates
  const backOfPhone = apply([0, 0, -1])
  const flat = (v) => Math.hypot(v[0], v[1])
  const v = flat(upScreen) >= flat(backOfPhone) ? upScreen : backOfPhone
  if (flat(v) < 1e-6) return null
  return norm360(Math.atan2(v[0], v[1]) * 180 / Math.PI)
}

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
  const heading = ios ? norm360(ev.webkitCompassHeading) : headingFromOrientation(ev)
  if (heading === null) return prev
  if (!absolute && prev && prev.source === 'absolute') return prev
  const samples = [...((prev && prev.samples) || []), heading].slice(-5)
  const accuracy = Number.isFinite(ev.webkitCompassAccuracy) ? ev.webkitCompassAccuracy : null
  return {
    heading,
    source: absolute ? 'absolute' : 'relative',
    at: Number.isFinite(ev.now) ? ev.now : null,
    accuracy,
    samples,
    quality: qiblaHeadingQuality({ accuracy })
  }
}

// A magnetometer that is wrong is worse than one that is silent. iOS reports how wrong it is in
// webkitCompassAccuracy. Only a negative value is a gate: Apple defines -1 as "not calibrated, readings are not
// usable", and a working iPhone reports 14 to 16 on a good run, so a threshold in that band would blank the
// needle on the one platform that reports accuracy at all. Above 25 the needle stays and the card adds the
// figure-eight as advice. Android reports nothing, so it takes the same path with no hint: no proxy is invented.
export function qiblaHeadingQuality({ accuracy = null } = {}) {
  if (!Number.isFinite(accuracy)) return 'good'
  if (accuracy < 0) return 'invalid'
  return accuracy > 25 ? 'rough' : 'good'
}

// One calculation drives both the needle and the sentence, so the arrow and the words can never disagree.
// No heading means no needle, always: not a still one, not a spinning one, and not the last heading the
// device happened to report before it stopped. A heading older than staleMs counts as no heading.
export function qiblaCardState({ coordTag = '', heading = null, headingAt = null, now = Date.now(), staleMs = 4000, declinationDeg = 0, awaitingTap = false, headingQuality = 'good', permission = 'granted', everHeard = false } = {}) {
  const m = String(coordTag || '').match(/^(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)$/)
  const lat = m ? Number(m[1]) : NaN
  const lng = m ? Number(m[2]) : NaN
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return { ok: false, mode: 'no-place' }
  const { degrees, dirLabel } = calcQiblaAngle(lat, lng)
  const hasHeading = Number.isFinite(heading) && (headingAt === null || (Number.isFinite(headingAt) && now - headingAt <= staleMs))
  // A heading the sensor itself does not trust is not a heading: no needle, and the card asks for the figure-eight
  // instead of pointing somewhere wrong with confidence.
  const calibrated = headingQuality !== 'invalid'
  const rough = headingQuality === 'rough'
  const fresh = hasHeading && calibrated
  // A compass sensor reports a magnetic heading. The bearing above is a true-north bearing. Subtracting one from
  // the other without the declination mixes two references and tilts every reading by the local declination.
  // When the declination is not known the card does not guess: it keeps the raw heading and says which north it
  // is using.
  const knownDeclination = Number.isFinite(declinationDeg)
  const declination = knownDeclination ? declinationDeg : 0
  const northRef = knownDeclination ? 'true' : 'magnetic'
  const trueHeading = fresh ? ((heading + declination) % 360 + 360) % 360 : null
  const northWordsAr = northRef === 'true' ? wt("من الشمال") : wt("من الشمال المغناطيسي")
  const northWordsEn = northRef === 'true' ? 'from north' : 'from magnetic north'
  // The card can report eight reasons, each a state of the device rather than a mood:
  //   live / rough   the sensor is reporting and the number on the card is being followed
  //   calibrate      the sensor reports its own reading as unusable
  //   permission     the platform has not been asked yet, and only a tap can ask it
  //   denied         the person (or the browser) said no
  //   no-sensor      there is no orientation API at all
  //   silent         the API exists and the permission is on, but nothing has ever arrived
  //   stalled        it was reporting and it stopped, which is a different fact from never having started
  // The order matters: a fresh heading outranks everything, and a refusal outranks silence.
  const reason = fresh
    ? (rough ? 'rough' : 'live')
    : hasHeading && !calibrated
      ? 'calibrate'
      : permission === 'unsupported'
        ? 'no-sensor'
        : awaitingTap
          ? 'permission'
          : permission === 'denied'
            ? 'denied'
            : everHeard
              ? 'stalled'
              : 'silent'
  // The one action that leaves the state, and only where an action exists. There is no button that re-asks a
  // sensor that is not there, and no button that fixes a figure-eight.
  const action = reason === 'permission' ? 'enable' : reason === 'denied' || reason === 'stalled' ? 'retry' : null
  const tailAr = {
    live: wt(" لفّ الموبايل لحد ما السهم يطلع لفوق."),
    rough: wt(" لفّ الموبايل لحد ما السهم يطلع لفوق. البوصلة مش مضبوطة، حرّك الموبايل في الهوا على شكل 8."),
    calibrate: wt(" البوصلة مش مضبوطة، فمفيش سهم دلوقتي. حرّك الموبايل في الهوا على شكل 8 وبعدها هيرجع."),
    permission: wt(" دوس «فعّل البوصلة» عشان يظهر السهم."),
    denied: wt(" صلاحية البوصلة مقفولة، فمفيش سهم. افتحها من إعدادات المتصفح للموقع، وبعدين دوس «جرّب تاني»."),
    'no-sensor': wt(" الموبايل ده مفيهوش بوصلة، فمفيش سهم هنا، والدرجة اللي فوق هي اتجاه القبلة من الشمال."),
    silent: wt(" البوصلة ساكتة، مفيش قراءة واصلة منها، فمفيش سهم هنا."),
    stalled: wt(" قراءة البوصلة وقفت، فشلت السهم. جرّب تاني، ولو ما اشتغلتش قرّب الموبايل من شباك أو مكان مفتوح.")
  }
  const tailEn = {
    live: ' Turn the phone until the arrow points up.',
    rough: ' Turn the phone until the arrow points up. The compass is not calibrated: move the phone in a figure eight.',
    calibrate: ' The compass is not calibrated, so there is no arrow right now. Move the phone in a figure eight and it comes back.',
    permission: ' Turn the compass on to show the arrow.',
    denied: ' The compass permission is off, so there is no arrow. Allow it in the browser settings for this site, then try again.',
    'no-sensor': ' This device has no compass, so there is no arrow here. The figure above is the qibla bearing from north.',
    silent: ' The compass is silent: nothing is arriving from it, so there is no arrow here.',
    stalled: ' The compass stopped reporting, so the arrow is gone. Try again, and if it stays silent move the phone to an open spot.'
  }
  return {
    ok: true,
    bearing: degrees,
    dirLabel,
    distanceKm: distanceToKaabaKm(lat, lng),
    mode: fresh ? 'needle' : 'no-heading',
    reason,
    action,
    trueHeading,
    northRef,
    rotationDeg: fresh ? ((degrees - trueHeading) % 360 + 360) % 360 : null,
    sentenceAr: wt("القبلة على {degrees}° {north}، يعني ناحية {dir}.{tail}", {degrees: (degrees), north: (northWordsAr), dir: (dirLabel), tail: (tailAr[reason])}),
    sentenceEn: `The qibla is ${degrees} degrees ${northWordsEn}.${tailEn[reason]}`
  }
}

// The two orientation listeners, in one place, so the card can attach them on mount, detach on unmount, and
// attach them again when the app comes back to the foreground. iOS suspends orientation events while the app is
// backgrounded, so without the second attach the last heading ages past the staleness window and the needle never
// comes back. addEventListener with the same function is idempotent, so re-attaching is safe.
export function attachOrientationListeners({ target, onAbsolute, onRelative }) {
  if (!target || typeof target.addEventListener !== 'function') return () => {}
  target.addEventListener('deviceorientationabsolute', onAbsolute, true)
  target.addEventListener('deviceorientation', onRelative, true)
  return () => {
    target.removeEventListener('deviceorientationabsolute', onAbsolute, true)
    target.removeEventListener('deviceorientation', onRelative, true)
  }
}
