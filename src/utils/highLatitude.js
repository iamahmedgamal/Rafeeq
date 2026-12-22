// High latitudes, where the sun does not reach the angle a prayer needs.
//
// Above roughly 48° in midsummer the sun never drops 18° below the horizon, so Fajr and Isha have no
// astronomical answer. The provider still returns something for those places, and what it returns is
// not a time: Tromsø on 21 June comes back with 00:46 for Fajr, for sunrise and for Isha, the same
// minute for three different events. Printing that, scheduling a notification at it, or playing an
// adhan at it would all be a claim about a prayer that nobody can stand behind.
//
// So there are four published ways to divide the night instead, the person picks one, and every time
// this app prints or schedules a prayer it checks that the result is a real sequence: Fajr before
// sunrise, sunrise before Dhuhr, Maghrib before Isha. When the chosen rule cannot produce that, the
// day carries a warning and no time is claimed for it.
import { solarDay, clockMinutes } from './prayerSolar.js'
import { wt } from './worshipI18n.js'

export const HIGH_LATITUDE_KEY = 'rafeeq_high_latitude_rule'

// The four rules, each with the body that publishes it. `seventh` is the default because it is the
// one the Muslim World League method divides the night with, and that is the method most of this
// app's countries are on.
export const HIGH_LATITUDE_RULES = [
  {
    id: 'seventh',
    label: wt("الأُسبع"),
    labelEn: 'One seventh',
    note: wt("الليل يتقسم سبع أجزاء: الفجر قبل الشروق بجزء، والعشاء بعد المغرب بجزء."),
    noteEn: 'The night is split into seven: Fajr a seventh before sunrise, Isha a seventh after Maghrib.',
    source: wt("رابطة العالم الإسلامي (طريقة MWL)"),
    sourceEn: 'Muslim World League',
  },
  {
    id: 'middle',
    label: wt("منتصف الليل"),
    labelEn: 'Middle of the night',
    note: wt("الفجر عند منتصف الليل اللي انتهى بشروق النهارده، والعشاء عند منتصف الليل اللي بيبدأ بعد مغرب النهارده."),
    noteEn: 'Fajr at the middle of the night that ended at this morning sunrise, Isha at the middle of the night that starts after this evening Maghrib.',
    source: wt("الجمعية الإسلامية لأمريكا الشمالية (ISNA)"),
    sourceEn: 'ISNA',
  },
  {
    id: 'angle',
    label: wt("زاوية مخفَّضة"),
    labelEn: 'Reduced angle',
    note: wt("نفس زاوية الفجر والعشاء لكن بتتخفّض درجة درجة لحد ما الشمس توصلها فعلًا في اليوم ده."),
    noteEn: 'The same Fajr and Isha angle, lowered a degree at a time until the sun actually reaches it that day.',
    source: wt("ممارسة شائعة في الحساب الفلكي"),
    sourceEn: 'Common solar practice',
  },
  {
    id: 'nearest',
    label: wt("أقرب خط عرض"),
    labelEn: 'Nearest latitude',
    note: wt("لو الشمس مش بتغيب خالص، اليوم كله بيتحسب على أقرب خط عرض بتغيب فيه الشمس في نفس اليوم وبنفس خط الطول، والليل بيتقسم سبع أجزاء."),
    noteEn: 'When the sun never sets, the whole day is computed at the nearest latitude where it does set, on the same longitude, and the night is split into seven.',
    source: wt("طريقة أقرب خط عرض في الحساب الفلكي"),
    sourceEn: 'The nearest-latitude method',
  },
]

export function highLatitudeRuleById(id) {
  return HIGH_LATITUDE_RULES.find(rule => rule.id === id) || HIGH_LATITUDE_RULES[0]
}

export function readHighLatitudeRule() {
  try {
    const stored = localStorage.getItem(HIGH_LATITUDE_KEY)
    return HIGH_LATITUDE_RULES.some(rule => rule.id === stored) ? stored : 'seventh'
  } catch {
    return 'seventh'
  }
}

export function saveHighLatitudeRule(id) {
  const rule = highLatitudeRuleById(id)
  try { localStorage.setItem(HIGH_LATITUDE_KEY, rule.id) } catch {}
  return rule.id
}

const ORDER = ['Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib', 'Isha']

const minutesOf = value => {
  const match = String(value || '').match(/^(\d{1,2}):(\d{2})/)
  return match ? Number(match[1]) * 60 + Number(match[2]) : null
}

// Which times are out of order, if any. A day is usable only when every time is present, strictly
// after the one before it, and on its own minute: two prayers on the same clock minute is the one
// thing this app will not print, schedule or call to.
//
// `allowDayApart` lets two prayers share a clock minute when they are a day apart. The provider
// repeating one minute for several prayers (Tromso in June: 00:46 for Fajr, sunrise and Isha) is a
// day that cannot be stood behind, and stays a problem. A rule that divides the night is a different
// case: at midsummer the middle of the night is the same clock minute every night, so its Fajr and
// its Isha land on one clock minute twenty-four hours apart - two real, ordered times, and the
// absolute order check still holds them in sequence.
export function prayerOrderProblems(timings, { allowDayApart = false } = {}) {
  const problems = []
  const seen = []
  for (const key of ORDER) {
    const minutes = minutesOf(timings?.[key])
    if (minutes === null) { problems.push(`${key} missing`); continue }
    if (seen.length && minutes <= seen[seen.length - 1].minutes) {
      problems.push(`${key} ${timings[key]} not after ${seen[seen.length - 1].key} ${seen[seen.length - 1].value}`)
    }
    const clock = ((minutes % 1440) + 1440) % 1440
    const clash = allowDayApart ? undefined : seen.find(entry => entry.clock === clock)
    if (clash) problems.push(`${key} and ${clash.key} both at ${timings[key]}`)
    seen.push({ key, minutes, clock, value: timings[key] })
  }
  return problems
}

const nextDateKey = dateKey => {
  const [y, m, d] = String(dateKey || '').split('-').map(Number)
  if (!Number.isFinite(y) || !Number.isFinite(m) || !Number.isFinite(d)) return ''
  const next = new Date(Date.UTC(y, m - 1, d + 1))
  return `${next.getUTCFullYear()}-${String(next.getUTCMonth() + 1).padStart(2, '0')}-${String(next.getUTCDate()).padStart(2, '0')}`
}

const prevDateKey = dateKey => {
  const [y, m, d] = String(dateKey || '').split('-').map(Number)
  if (!Number.isFinite(y) || !Number.isFinite(m) || !Number.isFinite(d)) return ''
  const prev = new Date(Date.UTC(y, m - 1, d - 1))
  return `${prev.getUTCFullYear()}-${String(prev.getUTCMonth() + 1).padStart(2, '0')}-${String(prev.getUTCDate()).padStart(2, '0')}`
}

// Tonight (sunset to sunrise tomorrow) and last night (yesterday's sunset to today's sunrise), in minutes.
// Isha is a portion of tonight; Fajr is a portion of the night that ENDED at today's sunrise. Dividing
// tonight's length and anchoring it to tomorrow's sunrise printed tomorrow's Fajr as today's, which at
// 55-70 degrees in spring is 2-10 minutes early - praying before the time.
export function nightSpan({ dateKey, latitude, longitude, timezone }) {
  const today = solarDay({ dateKey, latitude, longitude, timezone })
  const tomorrow = solarDay({ dateKey: nextDateKey(dateKey), latitude, longitude, timezone })
  if (!today || !tomorrow) return null
  const sunset = today.sunset
  const sunriseToday = today.sunrise
  const sunriseNext = tomorrow.sunrise
  if (!Number.isFinite(sunset) || !Number.isFinite(sunriseToday) || !Number.isFinite(sunriseNext)) return null
  const night = 1440 - sunset + sunriseNext
  if (!Number.isFinite(night) || night <= 0 || night >= 1440) return null
  const yesterday = solarDay({ dateKey: prevDateKey(dateKey), latitude, longitude, timezone })
  const prevNight = yesterday && Number.isFinite(yesterday.sunset) ? 1440 - yesterday.sunset + sunriseToday : NaN
  const nightPrev = Number.isFinite(prevNight) && prevNight > 0 && prevNight < 1440 ? prevNight : night
  return { sunset, sunriseNext, night, sunriseToday, nightPrev }
}

// Fajr and Isha from the chosen rule, in local clock minutes.
function ruleTimes({ rule, span, latitude }) {
  const { sunset, night, sunriseToday, nightPrev } = span
  if (rule === 'seventh') {
    return { fajr: sunriseToday - nightPrev / 7, isha: sunset + night / 7 }
  }
  if (rule === 'middle') {
    // Each end is the middle of its OWN night: Fajr of the night that ended this morning, Isha of tonight.
    return { fajr: sunriseToday - nightPrev / 2, isha: sunset + night / 2 }
  }
  // Reduced angle: lower the two angles a degree at a time until the sun reaches them today.
  const sun = span.sun
  for (let angle = 18; angle >= 12; angle--) {
    const fajr = sun.timeAtAngle(-angle, false)
    const isha = sun.timeAtAngle(-angle, true)
    if (Number.isFinite(fajr) && Number.isFinite(isha) && fajr < isha) return { fajr, isha, angle }
  }
  return null
}

// The nearest latitude toward the equator where the sun still rises and sets that day, and that day's sun.
// A degree at a time is finer than anyone can feel and coarse enough to reach a real sunset in a few steps.
function nearestLatitudeSun({ dateKey, latitude, longitude, timezone }) {
  const towardEquator = latitude >= 0 ? -1 : 1
  for (let step = 1; step <= 60; step++) {
    const candidate = latitude + towardEquator * step
    const sun = solarDay({ dateKey, latitude: candidate, longitude, timezone })
    if (!sun || !Number.isFinite(sun.sunrise) || !Number.isFinite(sun.sunset)) continue
    if (!(sun.sunset > sun.sunrise) || sun.sunset >= 1440) continue
    return { sun, latitude: candidate }
  }
  return null
}

// The nearest-latitude day: every solar event of that day recomputed at the latitude where the sun does set,
// on the same longitude and clock. The night there is divided one seventh at both ends. Dhuhr is left alone
// because solar noon depends on longitude, not latitude.
function nearestTimes({ dateKey, latitude, longitude, timezone, asrFactor = 1 }) {
  const found = nearestLatitudeSun({ dateKey, latitude, longitude, timezone })
  if (!found) return null
  const { sun } = found
  const next = solarDay({ dateKey: nextDateKey(dateKey), latitude: found.latitude, longitude, timezone })
  if (!next || !Number.isFinite(next.sunrise)) return null
  const night = 1440 - sun.sunset + next.sunrise
  if (!(night > 0 && night < 1440)) return null
  const share = night / 7
  // Same anchoring as nightSpan: Fajr is a portion of the night that ended at this sunrise, at the
  // latitude the rule settled on.
  const prev = solarDay({ dateKey: prevDateKey(dateKey), latitude: found.latitude, longitude, timezone })
  const prevNight = prev && Number.isFinite(prev.sunset) ? 1440 - prev.sunset + sun.sunrise : NaN
  const prevShare = Number.isFinite(prevNight) && prevNight > 0 && prevNight < 1440 ? prevNight / 7 : share
  const asr = sun.timeAtAsr(asrFactor === 2 ? 2 : 1)
  return {
    fajr: sun.sunrise - prevShare,
    sunrise: sun.sunrise,
    asr: Number.isFinite(asr) ? asr : null,
    maghrib: sun.sunset,
    isha: sun.sunset + share,
    latitude: found.latitude,
  }
}

// Above the polar circle in summer the sunset lands after midnight, and the provider writes it as 00:03: read
// as a clock that is 24 hours early, it looks like Maghrib before sunrise. A time that falls before the one
// before it is the same prayer on the next day, and it is written 24:03 so every reader knows which day it is.
export function normalizeDayTimes(timings) {
  if (!timings || typeof timings !== 'object') return timings
  const next = { ...timings }
  let previous = -Infinity
  for (const key of ORDER) {
    const minutes = minutesOf(next[key])
    if (minutes === null) continue
    if (minutes < previous && (key === 'Maghrib' || key === 'Isha')) {
      const wrapped = minutes + 1440
      if (wrapped > previous) {
        const suffix = (String(next[key]).match(/^\d{1,2}:\d{2}(.*)$/) || [])[1] || ''
        const hour = Math.floor(wrapped / 60)
        next[key] = `${String(hour).padStart(2, '0')}:${String(wrapped % 60).padStart(2, '0')}${suffix}`
        previous = wrapped
        continue
      }
    }
    previous = minutes
  }
  return next
}

// The day with its Fajr and Isha replaced by the chosen rule, or with a warning when the rule cannot
// produce a sequence this app is willing to print.
export function applyHighLatitude({ timings, dateKey, latitude, longitude, timezone, rule = 'seventh', asrFactor = 1 }) {
  const chosen = highLatitudeRuleById(rule).id
  if (!timings || typeof timings !== 'object') return { timings, applied: '', warning: '' }
  const normalized = normalizeDayTimes(timings)
  const problems = prayerOrderProblems(normalized)
  // Nothing to do on the overwhelming majority of days: the sun reached the angle and the times are
  // already in order. The rule is a fallback, not a replacement.
  if (!problems.length) return { timings: normalized, applied: '', warning: '' }
  const suffix = key => (String(timings?.[key] || '').match(/^\d{1,2}:\d{2}(.*)$/) || [])[1] || ''
  // A rule can put Isha after midnight, and the hour keeps its day: 24:49, not 00:49, which would read as a
  // time 21 hours before Maghrib.
  const keepDay = (minutes, round) => {
    const total = round === 'up' ? Math.ceil(minutes - 1e-9) : Math.floor(minutes)
    const hour = Math.floor(total / 60)
    return `${String(hour).padStart(2, '0')}:${String(total - hour * 60).padStart(2, '0')}`
  }
  const finish = (next, applied) => {
    const after = prayerOrderProblems(next, { allowDayApart: true })
    if (after.length) {
      // The rule ran and still did not give a sequence: say so, and let the caller withhold the times.
      return {
        timings: next,
        applied,
        warning: applied === 'middle'
          ? wt("في اليوم ده الفجر والعشاء بيقعوا في نفس اللحظة بقاعدة منتصف الليل، فمفيش وقت مؤكد يتعرض أو يتنبّه عليه.")
          : wt("قاعدة خطوط العرض العالية ما وصلتش لترتيب صحيح للصلوات في اليوم ده، فالمواقيت مش مؤكدة."),
        problems: after,
      }
    }
    return { timings: next, applied, warning: '' }
  }
  // Nearest latitude: the whole day is recomputed at the latitude where the sun does set. Sunrise and Maghrib
  // are replaced with it too, because the provider's sunrise and sunset on a day with no sunset are not times.
  if (chosen === 'nearest') {
    const full = nearestTimes({ dateKey, latitude, longitude, timezone, asrFactor })
    if (!full) {
      return { timings: normalized, applied: '', warning: wt("قاعدة «أقرب خط عرض» ما لقتش خط عرض بتغيب فيه الشمس في اليوم ده، فالمواقيت مش مؤكدة.") }
    }
    const next = {
      ...normalized,
      Fajr: keepDay(full.fajr, 'up') + suffix('Fajr'),
      Sunrise: keepDay(full.sunrise, 'down') + suffix('Sunrise'),
      ...(full.asr === null ? {} : { Asr: keepDay(full.asr, 'up') + suffix('Asr') }),
      Maghrib: keepDay(full.maghrib, 'up') + suffix('Maghrib'),
      Isha: keepDay(full.isha, 'up') + suffix('Isha'),
    }
    return { ...finish(next, chosen), latitudeUsed: full.latitude }
  }
  const span = nightSpan({ dateKey, latitude, longitude, timezone })
  const sun = solarDay({ dateKey, latitude, longitude, timezone })
  if (!span || !sun) {
    return { timings: normalized, applied: '', warning: wt("تعذّر حساب قاعدة خطوط العرض العالية لهذا اليوم، فالمواقيت المعروضة مش مؤكدة.") }
  }
  const produced = ruleTimes({ rule: chosen, span: { ...span, sun }, latitude })
  if (!produced || !Number.isFinite(produced.fajr) || !Number.isFinite(produced.isha)) {
    return { timings: normalized, applied: '', warning: wt("قاعدة خطوط العرض العالية المختارة مش قادرة تحدد الفجر والعشاء في اليوم ده.") }
  }
  const next = {
    ...normalized,
    Fajr: keepDay(produced.fajr, 'up') + suffix('Fajr'),
    Isha: keepDay(produced.isha, 'up') + suffix('Isha'),
  }
  return { ...finish(next, chosen), angle: produced.angle }
}

// Every day of a calendar, in one pass. A day keeps what it was given plus `highLatitude` when a rule
// wrote its Fajr or Isha, and `timeWarning` when the times cannot be stood behind.
export function applyHighLatitudeToDays(days, { latitude, longitude, rule, asrFactor = 1 } = {}) {
  // Without a place there is no night to divide: the city path in Egypt has no need for any of this, and a
  // warning on every day would be noise about a problem that does not exist there.
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return Array.isArray(days) ? days : []
  return (Array.isArray(days) ? days : []).map(day => {
    if (!day || !day.timings) return day
    const result = applyHighLatitude({
      timings: day.timings, dateKey: day.dateKey,
      latitude, longitude,
      timezone: day.timezone, rule, asrFactor,
    })
    if (!result.applied && !result.warning) {
      return result.timings === day.timings ? day : { ...day, timings: result.timings }
    }
    return {
      ...day,
      timings: result.timings,
      ...(result.applied ? { highLatitude: result.applied } : {}),
      ...(result.warning ? { timeWarning: result.warning } : {}),
    }
  })
}

// Whether a day's times may be shown as times and scheduled as alerts.
export function dayTimesUsable(day) {
  if (!day || !day.timings || day.timeWarning) return false
  return prayerOrderProblems(day.timings, { allowDayApart: Boolean(day.highLatitude) }).length === 0
}

// The clock the person reads, or the reason there is none.
export function dayWarningLine(day) {
  return day?.timeWarning || ''
}

