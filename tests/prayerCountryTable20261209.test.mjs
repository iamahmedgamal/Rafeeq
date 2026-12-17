// A country's own published table wins over the provider's computation, and the numbers here are
// checked against one such table rather than against an opinion.
//
// Reference, read 09/12/2026 from https://awqaf.ye/Home/payertimespage: Sanaa, 16/11/2026 (Monday,
// 5 Jumada II 1448) gives Fajr 4:50, Shuruq 6:05, Dhuhr 11:57, Asr 3:04, Maghrib 5:40, Isha 6:36.
// The provider (AlAdhan, MWL, method 3) gives 04:51, 06:06, 11:48, 15:05, 17:30, 18:40 for the same
// place and day.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { solarDay, clockMinutes } from '../src/utils/prayerSolar.js'
import { applyCountryOverride, countryOverride, overrideDetail } from '../src/utils/prayerCountryOverride.js'
import { PRAYER_OVERRIDES } from '../src/data/prayerCountryOverrides.js'

const SANAA = { latitude: 15.3694, longitude: 44.1910, timezone: 'Asia/Aden', dateKey: '2026-11-16' }
const provider = {
  Fajr: '04:51 (AST)', Sunrise: '06:06 (AST)', Dhuhr: '11:48 (AST)',
  Asr: '15:05 (AST)', Maghrib: '17:30 (AST)', Isha: '18:40 (AST)',
}

test('the sun for Sanaa reproduces what the provider answered', () => {
  const day = solarDay(SANAA)
  assert.ok(day, 'the solar day must be computed')
  const near = (value, expected, label) => {
    assert.ok(Math.abs(value - expected) < 0.2, `${label}: ${value} vs ${expected}`)
  }
  near(day.transit, 11 * 60 + 47.97, 'transit')
  near(day.sunset, 17 * 60 + 30.15, 'sunset')
  near(day.sunrise, 6 * 60 + 5.79, 'sunrise')
  near(day.timeAtAngle(-18, false), 4 * 60 + 51.25, 'fajr 18')
  near(day.timeAtAngle(-17, true), 18 * 60 + 40.38, 'isha 17')
})

test('the Yemeni table lands on its own published minutes', () => {
  const timings = applyCountryOverride(provider, countryOverride('YE'), SANAA)
  assert.equal(timings.Dhuhr, '11:57 (AST)', 'Dhuhr is the transit plus the published precaution')
  assert.equal(timings.Maghrib, '17:40 (AST)', 'Maghrib is the sunset plus the published precaution')
  assert.equal(timings.Isha, '18:37 (AST)', 'Isha is the published 16 degrees, rounded up so the printed minute has started')
  assert.equal(timings.Fajr, provider.Fajr, 'Fajr is left as the provider answered it')
  assert.equal(timings.Asr, provider.Asr, 'Asr is left as the provider answered it')
  assert.equal(timings.Sunrise, provider.Sunrise, 'Sunrise is left as the provider answered it')
})

test('a country with no published table keeps the provider times untouched', () => {
  assert.equal(countryOverride('EG'), null)
  assert.equal(countryOverride(''), null)
  assert.equal(countryOverride(undefined), null)
  assert.equal(applyCountryOverride(provider, null, SANAA), provider, 'no override means the same object')
  const withoutPlace = applyCountryOverride(provider, countryOverride('YE'), { dateKey: '2026-11-16' })
  assert.equal(withoutPlace, provider, 'no coordinates means nothing to compute')
})

test('the override is never earlier than the published table', () => {
  const timings = applyCountryOverride(provider, countryOverride('YE'), SANAA)
  const minutes = value => Number(value.slice(0, 2)) * 60 + Number(value.slice(3, 5))
  assert.ok(minutes(timings.Dhuhr) >= 11 * 60 + 57, 'Dhuhr never precedes 11:57')
  assert.ok(minutes(timings.Maghrib) >= 17 * 60 + 40, 'Maghrib never precedes 17:40')
  assert.ok(minutes(timings.Isha) >= 18 * 60 + 36, 'Isha never precedes 18:36')
})

test('every override row carries a published source, a read date and its evidence', () => {
  const keys = ['Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib', 'Isha']
  for (const [code, row] of Object.entries(PRAYER_OVERRIDES)) {
    assert.match(code, /^[A-Z]{2}$/, `${code} is a country code`)
    assert.ok(['ihtiyat', 'angles'].includes(row.kind), `${code} names its kind`)
    assert.match(row.source, /^https:\/\//, `${code} cites the page it was read from`)
    assert.match(row.readAt, /^\d{4}-\d{2}-\d{2}$/, `${code} says when it was read`)
    assert.ok(String(row.evidence || '').length > 40, `${code} writes down the measurement behind its numbers`)
    assert.ok(row.bodyPhrase, `${code} names the body the way the screen prints it`)
    for (const [prayer, minutes] of Object.entries(row.ihtiyat || {})) {
      assert.ok(keys.includes(prayer), `${code} applies minutes to a real prayer`)
      assert.ok(Number.isFinite(minutes) && minutes >= 0 && minutes <= 30, `${code} keeps the precaution sane`)
    }
    if (row.fajrAngle !== undefined) assert.ok(row.fajrAngle >= 10 && row.fajrAngle <= 21, `${code} keeps the Fajr angle sane`)
    if (row.ishaAngle !== undefined) assert.ok(row.ishaAngle >= 10 && row.ishaAngle <= 21, `${code} keeps the angle sane`)
  }
})

test('the screen names the country table only when those times are the ones shown', () => {
  const src = fs.readFileSync(new URL('../src/components/Worship.jsx', import.meta.url), 'utf8')
  assert.match(src, /const countryTable = countryOverride\(prayers\?\.countryTable\)/, 'the line follows the snapshot, not the country picker')
  assert.match(src, /wt\("المواقيت على طريقة \{body\} \(\{detail\}\)\.", \{body: \(countryTable\.bodyPhrase\), detail: \(overrideDetail\(countryTable\)\)\}\)/, 'the line names the body')
  assert.match(src, /overrideDetail\(countryTable\)/, 'and says what the table adds')
  assert.match(src, /مفيش طريقة منشورة لبلدك عند AlAdhan/, 'the default is a fact about the provider, not about the country')
  assert.doesNotMatch(src, /مفيش جهة منشورة لبلدك\)/, 'the old claim about the country is gone')
})

test('the calendar applies the override and marks the day with the country it used', () => {
  const src = fs.readFileSync(new URL('../src/utils/prayerCalendar.js', import.meta.url), 'utf8')
  assert.match(src, /const override = countryOverride\(countryCode\)/)
  assert.match(src, /const timings = applyCountryOverride\(day\.timings, override, \{ dateKey, latitude, longitude, timezone \}\)/)
  assert.match(src, /countryTable: countryCode\.toUpperCase\(\)/)
})

test('a fix with no country picked takes the country from the provider zone, confirmed by the geocode', () => {
  const src = fs.readFileSync(new URL('../src/utils/prayerSchedule.js', import.meta.url), 'utf8')
  assert.match(src, /const devicePlace = location\.coordTag \? await resolveDevicePlace\(location\.latitude, location\.longitude\)/)
  assert.match(src, /const zoneCountry = countryForTimeZone\(days\[0\]\?\.timezone \|\| ''\)/)
  // The zone name is still the fallback, but the phone's own country now outranks it when the geocode puts the
  // fix inside that country; the comparison and the border case live in utils/deviceCountry.js.
  assert.match(src, /const decided = resolvePrayerCountry\(\{ zoneCountry, geocoded: geoCountry, locale: localeRegion\(\) \}\)/)
  assert.match(src, /countryAmbiguous = decided\.ambiguous/)
  assert.match(src, /return timings === day\.timings \? day : \{ \.\.\.day, countryTable: code, timings \}/, 'a day is stamped with the country only when the override replaced a time')
  assert.match(src, /countryAmbiguous: true/)
})

test('the geocoder returns the country of the fix, not only the city name', () => {
  const src = fs.readFileSync(new URL('../src/utils/freeApis.js', import.meta.url), 'utf8')
  assert.match(src, /export async function resolveDevicePlace\(lat,lng\)/)
  assert.match(src, /address\?\.country_code/)
  assert.match(src, /export async function resolveDeviceCity\(lat,lng\) \{\n  const \{ city \} = await resolveDevicePlace/)
})

test('a fix on a border asks for the country instead of guessing one', () => {
  const src = fs.readFileSync(new URL('../src/components/Worship.jsx', import.meta.url), 'utf8')
  assert.match(src, /data-testid="prayer-country-ambiguous"/)
  assert.match(src, /اختار بلدك من القايمة فوق/)
})

// Brunei. Read 09/12/2026 from https://www.mora.gov.bn/ (the KHEU prayer widget, whose table the
// site serves as "Backup_WaktuSebahyang"): Brunei-Muara, 09/12/2026 gives Suboh 4:54, Syuruk 6:17,
// Zohor 12:13, Asar 3:35, Maghrib 6:08, Isyak 7:22. The provider (AlAdhan, MWL, method 3) gives
// 05:02, 06:17, 12:12, 15:36, 18:08, 19:18 for the same place and day: the gap is the angle, not a
// precaution margin, so the row carries the angles and nothing else.
const BSB = { latitude: 4.9031, longitude: 114.9398, timezone: 'Asia/Brunei', dateKey: '2026-12-09' }
const bruneiProvider = {
  Fajr: '05:02', Sunrise: '06:17', Dhuhr: '12:12',
  Asr: '15:36', Maghrib: '18:08', Isha: '19:18',
}

// The published December 2026 table for Brunei-Muara, Fajr and Isha in clock minutes (day: [fajr, isha]).
const BRUNEI_DECEMBER = {
  1: [291, 1159], 2: [291, 1159], 3: [291, 1160], 4: [292, 1160], 5: [292, 1161],
  6: [293, 1161], 7: [293, 1161], 8: [293, 1162], 9: [294, 1162], 10: [294, 1163],
  11: [295, 1163], 12: [295, 1164], 13: [295, 1164], 14: [296, 1165], 15: [296, 1165],
  16: [297, 1166], 17: [297, 1166], 18: [298, 1167], 19: [298, 1167], 20: [299, 1168],
  21: [299, 1168], 22: [300, 1169], 23: [300, 1169], 24: [301, 1170], 25: [301, 1170],
  26: [302, 1171], 27: [302, 1171], 28: [303, 1172], 29: [303, 1172], 30: [304, 1173],
  31: [304, 1173],
}

test('the Brunei table moves Fajr and Isha to its own angles and leaves the rest alone', () => {
  const timings = applyCountryOverride(bruneiProvider, countryOverride('BN'), BSB)
  assert.equal(timings.Fajr, '04:54', 'Fajr is the published 20 degrees, rounded up so the printed minute has started')
  assert.equal(timings.Isha, '19:23', 'Isha is the published 18 degrees, rounded up so the printed minute has started')
  assert.equal(timings.Dhuhr, bruneiProvider.Dhuhr, 'Dhuhr stays as the provider answered it')
  assert.equal(timings.Asr, bruneiProvider.Asr, 'Asr stays as the provider answered it')
  assert.equal(timings.Maghrib, bruneiProvider.Maghrib, 'Maghrib stays as the provider answered it')
  assert.equal(timings.Sunrise, bruneiProvider.Sunrise, 'Sunrise stays as the provider answered it')
})

test('the Brunei angles sit inside a minute of the published table every day of December', () => {
  for (const [day, [fajr, isha]] of Object.entries(BRUNEI_DECEMBER)) {
    const dateKey = `2026-12-${String(day).padStart(2, '0')}`
    const sun = solarDay({ ...BSB, dateKey })
    assert.ok(sun, `${dateKey} has a solar day`)
    const fajrOut = sun.timeAtAngle(-20, false)
    const ishaOut = sun.timeAtAngle(-18, true)
    assert.ok(Math.abs(fajrOut - fajr) < 1, `${dateKey} Fajr ${fajrOut.toFixed(2)} vs the published ${fajr}`)
    assert.ok(Math.abs(ishaOut - isha) < 1, `${dateKey} Isha ${ishaOut.toFixed(2)} vs the published ${isha}`)
  }
})

test('a user in Kuala Belait lands on the district offset the table publishes', () => {
  const muara = solarDay(BSB)
  const belait = solarDay({ ...BSB, latitude: 4.5828, longitude: 114.1900 })
  const offset = belait.transit - muara.transit
  assert.ok(offset > 2.5 && offset < 3.5, `Kuala Belait is the published 3 minutes after Brunei-Muara, got ${offset.toFixed(2)}`)
})

test('the Brunei line names the body and both angles it sets', () => {
  const detail = overrideDetail(countryOverride('BN'))
  assert.match(detail, /وزاوية الفجر 20°/)
  assert.match(detail, /وزاوية العشاء 18°/)
  assert.doesNotMatch(detail, /احتياط/, 'the table adds no precaution minutes, so the screen claims none')
})

// The minute on the screen is the minute a person prays at. A time computed from an angle has no precaution
// around it, so it is rounded up: printing 04:53 for an event at 04:53:56 opens a window that has not opened.
// A time carrying the table's own margin is floored instead, which keeps it on the table's own minute.
test('no printed minute starts before the time it describes', () => {
  const asMinutes = value => Number(value.slice(0, 2)) * 60 + Number(value.slice(3, 5))
  const clock = minutes => `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`
  for (const [day, [fajr, isha]] of Object.entries(BRUNEI_DECEMBER)) {
    const dateKey = `2026-12-${String(day).padStart(2, '0')}`
    const out = applyCountryOverride(bruneiProvider, countryOverride('BN'), { ...BSB, dateKey })
    assert.ok(asMinutes(out.Fajr) >= fajr, `${dateKey}: Fajr prints ${out.Fajr} before the published ${clock(fajr)}`)
    assert.ok(asMinutes(out.Isha) >= isha, `${dateKey}: Isha prints ${out.Isha} before the published ${clock(isha)}`)
  }
  const sanna = applyCountryOverride(provider, countryOverride('YE'), SANAA)
  assert.ok(asMinutes(sanna.Dhuhr) >= 11 * 60 + 57, 'Sanaa Dhuhr keeps the table minute it matches')
  assert.ok(asMinutes(sanna.Maghrib) >= 17 * 60 + 40, 'Sanaa Maghrib keeps the table minute it matches')
  assert.ok(asMinutes(sanna.Isha) >= 18 * 60 + 36, 'Sanaa Isha never precedes the table')
})

// Thailand. Read 09/12/2026 from https://skthai.org/th/pages/28433: the 77-province page links every
// province to an Excel file on the office's own file manager, and Bangkok's file names its reference
// point in the title row (Nong Khaem, 13°42'00"N, 100°20'00"E). The file carries a normal-year and a
// leap-year block with no year anywhere in it, so it is a calendar rather than a 2026 table: the fit
// below is run on 2026 and on 2027 and both land inside the same minute.
const BANGKOK = { latitude: 13.7, longitude: 100.3333, timezone: 'Asia/Bangkok' }
// The published Fajr and Isha in clock minutes, one pair per day.
const THAILAND_DECEMBER = [
  [303, 1145], [303, 1145], [304, 1145], [304, 1146], [305, 1146], [305, 1146], [306, 1147],
  [306, 1147], [307, 1148], [307, 1148], [308, 1148], [308, 1149], [309, 1149], [309, 1150],
  [310, 1150], [310, 1151], [311, 1151], [311, 1151], [312, 1152], [312, 1152], [313, 1153],
  [313, 1153], [314, 1154], [314, 1154], [315, 1155], [315, 1155], [316, 1156], [316, 1156],
  [317, 1157], [317, 1158], [317, 1158],
]
const THAILAND_JANUARY = [
  [318, 1159], [318, 1159], [319, 1160], [319, 1160], [320, 1161], [320, 1161], [320, 1162],
  [321, 1162], [321, 1163], [321, 1163], [322, 1164], [322, 1164], [322, 1165], [323, 1165],
  [323, 1166], [323, 1166], [323, 1167], [324, 1167], [324, 1167], [324, 1168], [324, 1168],
  [324, 1169], [324, 1169], [324, 1170], [325, 1170], [325, 1170], [325, 1171], [325, 1171],
  [325, 1171], [325, 1172], [325, 1172],
]

test('the Thai angles sit inside a minute of the published table in both months (1.15 the worst day)', () => {
  for (const [month, table] of [['12', THAILAND_DECEMBER], ['01', THAILAND_JANUARY]]) {
    table.forEach(([fajr, isha], index) => {
      const dateKey = `2026-${month}-${String(index + 1).padStart(2, '0')}`
      const sun = solarDay({ ...BANGKOK, dateKey })
      assert.ok(sun, `${dateKey} has a solar day`)
      const fajrOut = sun.timeAtAngle(-20, false)
      const ishaOut = sun.timeAtAngle(-18, true)
      assert.ok(Math.abs(fajrOut - fajr) < 1.2, `${dateKey} Fajr ${fajrOut.toFixed(2)} vs the published ${fajr}`)
      assert.ok(Math.abs(ishaOut - isha) < 1.2, `${dateKey} Isha ${ishaOut.toFixed(2)} vs the published ${isha}`)
    })
  }
})

test('the year-less Thai calendar fits the next year as well as the one it was read in', () => {
  const sun = solarDay({ ...BANGKOK, dateKey: '2027-12-09' })
  assert.ok(sun, 'the next year has a solar day too')
  assert.ok(Math.abs(sun.timeAtAngle(-20, false) - 307) < 1, 'Fajr still lands on the published 5:07')
  assert.ok(Math.abs(sun.timeAtAngle(-18, true) - 1148) < 1, 'Isha still lands on the published 19:08')
})

test('the Thai line names the office and both angles it sets', () => {
  const detail = overrideDetail(countryOverride('TH'))
  assert.match(detail, /وزاوية الفجر 20°/)
  assert.match(detail, /وزاوية العشاء 18°/)
})

test('no Thai printed minute starts before the table it came from', () => {
  const asMinutes = value => Number(value.slice(0, 2)) * 60 + Number(value.slice(3, 5))
  const provider = { Fajr: '05:20', Sunrise: '06:26', Dhuhr: '12:12', Asr: '15:23', Maghrib: '17:50', Isha: '19:03' }
  THAILAND_DECEMBER.forEach(([fajr, isha], index) => {
    const dateKey = `2026-12-${String(index + 1).padStart(2, '0')}`
    const out = applyCountryOverride(provider, countryOverride('TH'), { ...BANGKOK, dateKey })
    assert.ok(asMinutes(out.Fajr) >= fajr, `${dateKey}: Fajr prints ${out.Fajr} before the published ${fajr}`)
    assert.ok(asMinutes(out.Isha) >= isha, `${dateKey}: Isha prints ${out.Isha} before the published ${isha}`)
  })
})
