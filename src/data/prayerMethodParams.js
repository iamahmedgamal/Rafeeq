// What each calculation method actually computes, so the app can compute it on the device.
//
// Every figure here is the provider's own, not a guess: the Fajr and Isha angles (or the Isha
// interval in minutes), the Maghrib angle or minutes, and the per-prayer offsets were read on
// 13 December 2026 from https://api.aladhan.com/v1/methods (the angles) and from the `meta` block of
// https://api.aladhan.com/v1/calendar/{year}/{month}?method={id} (the offsets, under `meta.offset`).
// The offsets are not decoration: the Turkish method moves Sunrise -7 and Maghrib +7, Dubai moves
// Dhuhr and Maghrib +3, Morocco +5, Portugal +5 on Dhuhr. A device computation that ignored them
// would be seven minutes off the times the same app shows when the provider answers.
//
// An Isha given in minutes is counted from Maghrib, not from sunset. Lisbon's Maghrib is sunset + 3
// and its Isha is 77 minutes after that, which is how the provider's own rows read.
//
// `local` says whether this app computes the method on the device. It is false where the provider's
// answer cannot be reproduced from these parameters, and a false row is not a promise: the app asks
// the provider instead of printing a number it cannot stand behind.
//   - 12 (France): at 48 degrees in June the 12-degree night is short and the provider shortens it
//     with its own angle-based rule; measured against the provider's calendar for Paris in June 2026,
//     Fajr and Isha came out ten minutes apart. This app fills a short night with the rule the person
//     chose (utils/highLatitude.js), which is a different answer, so the two would disagree on the
//     screen. Left to the provider.
//   - 15 (Moonsighting Committee): its Isha is a seasonal formula (shafaq), not an angle, and cannot
//     be reproduced from a table of angles at all.
//   - 99 (custom): the provider's custom method carries whatever the caller passed, which this app
//     never does and therefore cannot compute.
//
// The measurement behind the rows is in docs/PRAYER-LOCAL.md: Egypt's method 5 against Dar al-Ifta's
// own published table for ten towns over December 2026, and every method below against the provider's
// calendar for one month in a city of its own country.
export const PRAYER_METHOD_PARAMS = {
  0: { fajrAngle: 16, ishaAngle: 14, maghribAngle: 4, midnight: 'JAFARI', name: 'Shia Ithna-Ashari, Leva Institute, Qum' },
  1: { fajrAngle: 18, ishaAngle: 18, name: 'University of Islamic Sciences, Karachi' },
  2: { fajrAngle: 15, ishaAngle: 15, name: 'Islamic Society of North America (ISNA)' },
  3: { fajrAngle: 18, ishaAngle: 17, name: 'Muslim World League' },
  4: { fajrAngle: 18.5, ishaMinutes: 90, name: 'Umm Al-Qura University, Makkah' },
  5: { fajrAngle: 19.5, ishaAngle: 17.5, name: 'Egyptian General Authority of Survey' },
  7: { fajrAngle: 17.7, ishaAngle: 14, maghribAngle: 4.5, midnight: 'JAFARI', name: 'Institute of Geophysics, University of Tehran' },
  8: { fajrAngle: 19.5, ishaMinutes: 90, name: 'Gulf Region' },
  9: { fajrAngle: 18, ishaAngle: 17.5, name: 'Kuwait' },
  10: { fajrAngle: 18, ishaMinutes: 90, name: 'Qatar' },
  11: { fajrAngle: 20, ishaAngle: 18, name: 'Majlis Ugama Islam Singapura, Singapore' },
  12: { fajrAngle: 12, ishaAngle: 12, local: false, name: 'Union Organization Islamic de France' },
  13: { fajrAngle: 18, ishaAngle: 17, offsets: { Sunrise: -7, Dhuhr: 5, Asr: 4, Maghrib: 7 }, name: 'Diyanet İşleri Başkanlığı, Turkey (experimental)' },
  14: { fajrAngle: 16, ishaAngle: 15, name: 'Spiritual Administration of Muslims of Russia' },
  15: { local: false, name: 'Moonsighting Committee Worldwide (Moonsighting.com)' },
  16: { fajrAngle: 18.2, ishaAngle: 18.2, offsets: { Dhuhr: 3, Maghrib: 3 }, name: 'Dubai (experimental)' },
  17: { fajrAngle: 20, ishaAngle: 18, name: 'Jabatan Kemajuan Islam Malaysia (JAKIM)' },
  18: { fajrAngle: 18, ishaAngle: 18, name: 'Tunisia' },
  19: { fajrAngle: 18, ishaAngle: 17, name: 'Algeria' },
  20: { fajrAngle: 20, ishaAngle: 18, name: 'Kementerian Agama Republik Indonesia' },
  21: { fajrAngle: 19, ishaAngle: 17, offsets: { Dhuhr: 5, Maghrib: 5 }, name: 'Morocco' },
  22: { fajrAngle: 18, ishaMinutes: 77, maghribMinutes: 3, offsets: { Dhuhr: 5 }, name: 'Comunidade Islamica de Lisboa' },
  23: { fajrAngle: 18, ishaAngle: 18, maghribMinutes: 5, name: 'Ministry of Awqaf, Islamic Affairs and Holy Places, Jordan' },
  99: { local: false, name: 'Custom' },
}

// The parameters for one method, or null when the method is not one the device can compute. A row
// without an angle at all (15, 99) has nothing to compute with, so it is refused here rather than
// reaching the arithmetic and answering something plausible.
//
// The panel can publish a correction to any of these rows (19 Dec 2026, kind prayerMethod in
// utils/appContent.js): the authority moves an angle or adds a precaution minute, and the device should
// compute the new figure without waiting for a release. A correction is applied only over a method this
// build ships, and only in the shape the arithmetic reads: an Isha is an angle or a count of minutes,
// never both, so publishing one form clears the other instead of leaving the older one to win.
let OVERRIDES = {}
const OFFSET_KEYS = ['Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib', 'Isha']
const offsetKey = prayer => 'offset' + prayer

function mergeOverride(row, patch) {
  if (!patch) return row
  const next = { ...row }
  for (const [field, value] of Object.entries(patch)) {
    if (field.startsWith('offset')) continue
    next[field] = value
  }
  if (Number.isFinite(patch.ishaMinutes)) delete next.ishaAngle
  if (Number.isFinite(patch.ishaAngle)) delete next.ishaMinutes
  if (Number.isFinite(patch.maghribMinutes)) delete next.maghribAngle
  const offsets = { ...(row.offsets || {}) }
  for (const prayer of OFFSET_KEYS) {
    const value = patch[offsetKey(prayer)]
    if (Number.isInteger(value)) { if (value === 0) delete offsets[prayer]; else offsets[prayer] = value }
  }
  if (Object.keys(offsets).length) next.offsets = offsets
  else delete next.offsets
  return next
}

// What the panel published, already validated by utils/appContent.js. Passing nothing clears it, which is
// what a withdrawn publication does.
//
// A publication carries a version, a short fingerprint of the rows themselves. The saved schedule stamps it
// (utils/prayerSchedule.js), so a correction published while the app is open is not hidden behind a day-old
// snapshot: the stamp no longer matches, the day is computed again with the new angle, and the screens that
// are open re-run their load instead of waiting for tomorrow.
const listeners = new Set()
let VERSION = fingerprint({})

function fingerprint(map) {
  const parts = Object.keys(map).sort().map(id => id + ':' + JSON.stringify(map[id]))
  let hash = 2166136261
  for (const character of parts.join('|')) {
    hash ^= character.codePointAt(0)
    hash = Math.imul(hash, 16777619)
  }
  return (hash >>> 0).toString(16)
}

export function prayerTableVersion() { return VERSION }

export function subscribePrayerTable(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function setPrayerMethodOverrides(map) {
  const clean = {}
  for (const [id, patch] of Object.entries(map && typeof map === 'object' ? map : {})) {
    const method = Number(id)
    const shipped = PRAYER_METHOD_PARAMS[method]
    if (!shipped || shipped.local === false || !patch || typeof patch !== 'object') continue
    clean[method] = patch
  }
  OVERRIDES = clean
  const next = fingerprint(clean)
  if (next === VERSION) return
  VERSION = next
  for (const listener of [...listeners]) { try { listener(VERSION) } catch {} }
}

export function prayerMethodOverrides() { return OVERRIDES }

export function prayerMethodParams(method) {
  const id = Number(method)
  if (!Number.isFinite(id)) return null
  const shipped = PRAYER_METHOD_PARAMS[id]
  if (!shipped || shipped.local === false) return null
  const row = mergeOverride(shipped, OVERRIDES[id])
  if (!Number.isFinite(row.fajrAngle)) return null
  if (!Number.isFinite(row.ishaAngle) && !Number.isFinite(row.ishaMinutes)) return null
  return row
}
