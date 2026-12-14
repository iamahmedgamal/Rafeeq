// The occasions a day can carry, and the days off that follow from a month the authority announced.
//
// Two rules decide everything here, both Ahmed's (13 Dec 2026): every row carries its source, and a date that is
// not settled is left out rather than guessed. So an Islamic occasion is named only for a day Dar al-Ifta's
// announced month start has settled (utils/hijriEgypt.js), and the holiday row it produces carries the statement
// URL of the month that fixed it. Arithmetic on a month nobody announced would put a fast on a could-be Eid,
// which is a sin rather than a missed reminder.
//
// The national (Gregorian) rows are not duplicated: they are the Labour Ministry's list already in
// data/egyptHolidays.js, read from that one table so the card and the daily line cannot disagree.
import { HOLIDAYS_2026_REST, HOLIDAYS_2027 } from '../data/egyptHolidays.js'
import { normalizeStartRows } from './hijriEgypt.js'

const DAY = 86400000
const WEEKDAY_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

export function addDaysToKey(key, days) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(key || ''))
  if (!m) return ''
  return new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + days)).toISOString().slice(0, 10)
}

// One row per occasion, in two lengths. `card`/`cardDetail` are what the home card's fixed box can hold (326x20dp,
// nowrap: the card prints the detail only when «card · cardDetail» fits its 32-character budget); `line`/`detail`
// are the sentence the prayer screen prints. `tomorrow`/`tomorrowDetail` are the same occasion named the day before.
// Written in Egyptian Arabic like the rest of the app, and with Latin digits (Ahmed, 26 Nov: no Arabic-Indic
// numerals anywhere but the Quran).
export const HIJRI_OCCASIONS = [
  { hm: 1, day: 1, key: 'hijri-new-year', name: 'رأس السنة الهجرية', kind: 'occasion', card: 'رأس السنة الهجرية', cardDetail: '', line: 'رأس السنة الهجرية — كل عام وأنت بخير', detail: 'كل عام وأنت بخير.', tomorrow: 'رأس السنة الهجرية', tomorrowDetail: '' },
  { hm: 1, day: 9, key: 'tasua', name: 'تاسوعاء', kind: 'fast', card: 'تاسوعاء', cardDetail: 'صيامه سُنة', line: 'تاسوعاء — صيامه سُنة', detail: 'وعاشوراء بكرة.', tomorrow: 'تاسوعاء', tomorrowDetail: 'صيامه سُنة' },
  { hm: 1, day: 10, key: 'ashura', name: 'عاشوراء', kind: 'fast', card: 'عاشوراء', cardDetail: 'يكفّر سنة', line: 'عاشوراء — صيامه يكفّر السنة الماضية', detail: '', tomorrow: 'عاشوراء', tomorrowDetail: 'يكفّر سنة' },
  { hm: 3, day: 12, key: 'mawlid', name: 'المولد النبوي', kind: 'occasion', card: 'المولد النبوي', cardDetail: '', line: 'المولد النبوي الشريف', detail: '', tomorrow: 'المولد النبوي', tomorrowDetail: '' },
  { hm: 9, day: 1, key: 'ramadan-start', name: 'أول رمضان', kind: 'occasion', card: 'رمضان كريم', cardDetail: 'الشهر بدأ', line: 'رمضان كريم — الشهر بدأ', detail: 'نسأل الله أن يتقبل صيامك وقيامك.', tomorrow: 'أول رمضان', tomorrowDetail: '' },
  { hm: 10, day: 1, key: 'eid-fitr-1', name: 'عيد الفطر', kind: 'eid', card: 'عيد فطر مبارك', cardDetail: 'كل عام بخير', line: 'عيد فطر مبارك — كل عام وأنت بخير', detail: '', tomorrow: 'عيد الفطر', tomorrowDetail: 'كل عام بخير' },
  { hm: 10, day: 2, key: 'eid-fitr-2', name: 'عيد الفطر', kind: 'eid', card: 'عيد الفطر', cardDetail: 'تاني يوم', line: 'عيد الفطر — تاني يوم العيد', detail: '', tomorrow: 'عيد الفطر', tomorrowDetail: 'كل عام بخير' },
  { hm: 10, day: 3, key: 'eid-fitr-3', name: 'عيد الفطر', kind: 'eid', card: 'عيد الفطر', cardDetail: 'تالت يوم', line: 'عيد الفطر — تالت يوم العيد', detail: '', tomorrow: 'عيد الفطر', tomorrowDetail: 'كل عام بخير' },
  { hm: 12, day: 9, key: 'arafah', name: 'يوم عرفة', kind: 'fast', card: 'يوم عرفة', cardDetail: 'يكفّر سنتين', line: 'يوم عرفة — صيامه يكفّر السنة الماضية والباقية', detail: '', tomorrow: 'يوم عرفة', tomorrowDetail: 'يكفّر سنتين' },
  { hm: 12, day: 10, key: 'eid-adha-1', name: 'عيد الأضحى', kind: 'eid', card: 'عيد أضحى مبارك', cardDetail: 'كل عام بخير', line: 'عيد أضحى مبارك — كل عام وأنت بخير', detail: '', tomorrow: 'عيد الأضحى', tomorrowDetail: 'كل عام بخير' },
  { hm: 12, day: 11, key: 'eid-adha-2', name: 'عيد الأضحى', kind: 'eid', card: 'عيد الأضحى', cardDetail: 'تاني يوم', line: 'عيد الأضحى — تاني يوم العيد', detail: '', tomorrow: 'عيد الأضحى', tomorrowDetail: 'كل عام بخير' },
  { hm: 12, day: 12, key: 'eid-adha-3', name: 'عيد الأضحى', kind: 'eid', card: 'عيد الأضحى', cardDetail: 'تالت يوم', line: 'عيد الأضحى — تالت يوم العيد', detail: '', tomorrow: 'عيد الأضحى', tomorrowDetail: 'كل عام بخير' },
  { hm: 12, day: 13, key: 'eid-adha-4', name: 'عيد الأضحى', kind: 'eid', card: 'عيد الأضحى', cardDetail: 'رابع يوم', line: 'عيد الأضحى — رابع يوم العيد', detail: '', tomorrow: 'عيد الأضحى', tomorrowDetail: 'كل عام بخير' }
]

// The occasions on one Hijri day, from "DD-MM-YYYY" as the app writes it. The Hijri day itself is only ever the
// one utils/hijriEgypt.js settled, so nothing here has to re-decide whether a month started.
export function occasionsOn(hijriDateStr) {
  const m = /^(\d{1,2})-(\d{1,2})-(\d{4})$/.exec(String(hijriDateStr || '').trim())
  if (!m) return []
  const day = Number(m[1]), month = Number(m[2])
  return HIJRI_OCCASIONS.filter(row => row.hm === month && row.day === day)
}

// The national occasion on one Gregorian day, or null. `rows` lets the caller pass the published (dashboard-
// editable) list; with none it reads the bundled one, which is the whole table today.
export function nationalOccasionOn(dateKey, rows = null) {
  const list = Array.isArray(rows) ? rows : [...HOLIDAYS_2026_REST, ...HOLIDAYS_2027]
  return list.find(row => row && row.date === dateKey) || null
}

// The days off that follow from an announced month, each with the statement that fixed it. This is what makes
// Eid appear on the holidays card the moment its month is announced instead of being typed in by hand: the row
// exists, so the date exists, and when no row exists nothing is produced and the card keeps saying «لسه ما اتعلنش».
// Egypt's Eid al-Fitr block is the first three days of Shawwal, and the Arafah/Eid al-Adha block the 9th to the
// 13th of Dhul-Hijjah — the Labour Ministry decree names them as one block («وقفة عرفات وعيد الأضحى»).
const EID_NOTE = 'تاريخه من بيان دار الإفتاء، والتعطيل بيتأكد بقرار مجلس الوزراء.'

export function holidaysFromHijriRows(rows = []) {
  const list = normalizeStartRows(rows)
  const out = []
  const push = (row, offset, name) => {
    const date = addDaysToKey(row.start, offset)
    if (!date) return
    out.push({
      date,
      weekday: WEEKDAY_EN[new Date(`${date}T00:00:00Z`).getUTCDay()],
      name,
      type: 'religious-announced',
      closes: 'expected',
      cabinetDecreeNeeded: true,
      note: EID_NOTE,
      source: row.source || '',
      sourceKind: row.sourceKind || 'announced'
    })
  }
  for (const row of list) {
    if (row.hm === 10) for (const offset of [0, 1, 2]) push(row, offset, 'عيد الفطر')
    if (row.hm === 12) {
      push(row, 8, 'وقفة عرفات')
      for (const offset of [9, 10, 11, 12]) push(row, offset, 'عيد الأضحى')
    }
    if (row.hm === 1) push(row, 0, 'رأس السنة الهجرية')
    if (row.hm === 3) push(row, 11, 'المولد النبوي')
  }
  return out
}

// Which of the "not announced yet" rows are still unknown, given the months the app holds. A row that names its
// Hijri month disappears from the list as soon as that month is announced, so the card stops saying «لسه ما اتعلنش»
// about a date it now shows.
export function stillUnknownLeftOut(leftOut = [], rows = []) {
  const list = normalizeStartRows(rows)
  const known = month => list.some(row => Number(row.hy) === Number(month.hy) && Number(row.hm) === Number(month.hm))
  return (Array.isArray(leftOut) ? leftOut : []).filter(row => !(row && row.hy && row.hm && known(row)))
}

export { DAY }
