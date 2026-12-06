// Reads Dar al-Ifta's own month announcement and returns the month it declared.
//
// The authority writes its statement in prose with the dates spelled out in words — «وأن يوم الخميس
// الموافق التاسع عشر من شهر فبراير ... هو أول أيام شهر رمضان» — and never in digits. This module turns
// that sentence into a calendar day. It is deliberately strict: if the sentence is not in the shape it
// knows, it returns null and the caller writes nothing, so a changed page can never become a wrong date.
// The four statements it is tested against were read from dar-alifta.org on 06/12/2026.

// Normalising away the harakat first means one table serves both the fully vowelled statement and any
// plainer copy of it: أ/إ/آ all become ا, ى becomes ي, ة becomes ه, and the tatweel disappears.
function norm(value) {
  return String(value || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;|&#160;/g, ' ')
    .replace(/[\u064B-\u0652\u0670\u06D6-\u06ED\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ')
    .trim()
}

// Matching runs on a character-normalised copy; the label must not. prepare() builds both at once, with an
// index back into the raw string for every character it kept, so a month name can be read out exactly as the
// statement wrote it — «ذي الحجة» with its ة and its harakat — while the comparison still sees «ذي الحجه».
function prepare(value) {
  const raw = String(value || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;|&#160;/g, ' ')
  let matching = ''
  const index = []
  let space = -1
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i]
    if (/[\u064B-\u0652\u0670\u06D6-\u06ED\u0640]/.test(ch)) continue
    if (/\s/.test(ch)) { if (space < 0) space = i; continue }
    const plain = ch === 'أ' || ch === 'إ' || ch === 'آ' || ch === 'ٱ' ? 'ا' : ch === 'ى' ? 'ي' : ch === 'ة' ? 'ه' : ch
    if (space >= 0) {
      if (matching) { matching += ' '; index.push(space) }
      space = -1
    }
    matching += plain
    index.push(i)
  }
  return { matching, raw, index }
}

const key = norm

const HIJRI_MONTHS = {}
for (const [names, number] of [
  [['محرم'], 1],
  [['صفر'], 2],
  [['ربيع الأول', 'ربيع الاول', 'ربيع أول'], 3],
  [['ربيع الآخر', 'ربيع الاخر', 'ربيع الثاني', 'ربيع ثان'], 4],
  [['جمادى الأولى', 'جمادى الاولى', 'جمادى أولى'], 5],
  [['جمادى الآخرة', 'جمادى الاخرة', 'جمادى الثانية'], 6],
  [['رجب'], 7],
  [['شعبان'], 8],
  [['رمضان'], 9],
  [['شوال'], 10],
  [['ذو القعدة', 'ذي القعدة', 'ذو القعده', 'ذي القعده'], 11],
  [['ذو الحجة', 'ذي الحجة', 'ذو الحجه', 'ذي الحجه'], 12]
]) for (const name of names) HIJRI_MONTHS[key(name)] = number

const GREGORIAN_MONTHS = {}
for (const [names, number] of [
  [['يناير', 'كانون الثاني'], 1],
  [['فبراير', 'شباط'], 2],
  [['مارس', 'آذار'], 3],
  [['أبريل', 'ابريل', 'نيسان'], 4],
  [['مايو', 'أيار', 'ايار'], 5],
  [['يونيو', 'حزيران'], 6],
  [['يوليو', 'تموز'], 7],
  [['أغسطس', 'اغسطس', 'آب'], 8],
  [['سبتمبر', 'أيلول', 'ايلول'], 9],
  [['أكتوبر', 'اكتوبر', 'تشرين الأول'], 10],
  [['نوفمبر', 'تشرين الثاني'], 11],
  [['ديسمبر', 'كانون الأول'], 12]
]) for (const name of names) GREGORIAN_MONTHS[key(name)] = number

const UNITS = { 'الحادي': 1, 'الاول': 1, 'واحد': 1, 'الاولي': 1, 'الثاني': 2, 'اثنان': 2, 'الثالث': 3, 'ثلاثه': 3, 'الرابع': 4, 'اربعه': 4, 'الخامس': 5, 'خمسه': 5, 'السادس': 6, 'سته': 6, 'السابع': 7, 'سبعه': 7, 'الثامن': 8, 'ثمانيه': 8, 'التاسع': 9, 'تسعه': 9 }
const TENS = { 'العاشر': 10, 'عشره': 10, 'عشر': 10, 'العشرون': 20, 'العشرين': 20, 'عشرون': 20, 'عشرين': 20, 'الثلاثون': 30, 'الثلاثين': 30, 'ثلاثون': 30, 'ثلاثين': 30, 'الاربعون': 40, 'الاربعين': 40, 'اربعون': 40, 'اربعين': 40, 'الخمسون': 50, 'الخمسين': 50, 'خمسون': 50, 'خمسين': 50, 'الستون': 60, 'الستين': 60, 'ستون': 60, 'ستين': 60, 'السبعون': 70, 'السبعين': 70, 'سبعون': 70, 'سبعين': 70, 'الثمانون': 80, 'الثمانين': 80, 'ثمانون': 80, 'ثمانين': 80, 'التسعون': 90, 'التسعين': 90, 'تسعون': 90, 'تسعين': 90 }
const HUNDREDS = { 'مائه': 100, 'مائهً': 100, 'مائتان': 200, 'مائتين': 200, 'ثلاثمائه': 300, 'اربعمائه': 400, 'خمسمائه': 500, 'ستمائه': 600, 'سبعمائه': 700, 'ثمانمائه': 800, 'تسعمائه': 900 }
const THOUSANDS = { 'الف': 1000, 'الفين': 2000, 'الاف': 1000 }

// A spelled-out number between one and thirty, or a year: «التاسع عشر», «التاسع والعشرين», «ألف وأربعمائة
// وسبعة وأربعين». Returns null on anything it does not recognise, never a partial number.
export function wordsToNumber(phrase) {
  const tokens = key(phrase).split(' ').filter(Boolean).map(token => token.replace(/^و/, ''))
  if (!tokens.length) return null
  let total = 0
  let small = 0
  let seen = false
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i]
    const thousand = THOUSANDS[token]
    if (thousand !== undefined) { total += thousand; seen = true; continue }
    const hundred = HUNDREDS[token]
    if (hundred !== undefined) { small += hundred; seen = true; continue }
    const tens = TENS[token]
    const unit = UNITS[token]
    if (tens !== undefined) {
      // «التاسع عشر» is a unit followed by عشر, which reads as a teen, not nine plus ten.
      // «التاسع عشر»: the unit was counted on the previous token, so عشر adds ten to it, not another nine.
      if (tens === 10 && i > 0 && UNITS[tokens[i - 1]] !== undefined) {
        small += 10
        continue
      }
      small += tens
      seen = true
      continue
    }
    if (unit !== undefined) { small += unit; seen = true; continue }
    return null
  }
  return seen ? total + small : null
}

// The month Dar al-Ifta declared, or null when the text is not a statement in the expected shape.
export function parseAnnouncement(text) {
  const { matching, raw, index } = prepare(text)
  if (!matching) return null
  // The date has to sit in the same clause as «هو أول أيام», not merely somewhere before it. Both February
  // statements name two days — «يوم الأربعاء الموافق الثامن عشر ... هو المتمم لشعبان، وأن يوم الخميس الموافق
  // التاسع عشر ... هو أول أيام رمضان» — and a looser rule silently answered with the completion day when the
  // first-day clause did not parse. One clause, one date, or nothing.
  const marker = matching.indexOf('هو اول ايام')
  if (marker < 0) return null
  const separator = ch => /[،.,؛\n]/.test(ch)
  let from = marker
  let to = marker + 'هو اول ايام'.length
  while (from > 0 && !separator(matching[from - 1])) from--
  while (to < matching.length && !separator(matching[to])) to++
  const clause = matching.slice(from, to)
  if (clause.split('الموافق').length - 1 !== 1) return null
  const dates = [...clause.matchAll(/الموافق (.+?) من شهر (.+?) لعام (.+?) ميلادي/g)]
  if (dates.length !== 1) return null
  const declared = /هو اول ايام شهر (.+?) لعام (.+?) هجري/.exec(clause)
  if (!declared) return null
  const hm = HIJRI_MONTHS[key(declared[1])]
  const hy = wordsToNumber(declared[2])
  if (!hm || !Number.isInteger(hy) || hy < 1300 || hy > 1600) return null
  const [, dayWords, monthWord, yearWords] = dates[0]
  const day = wordsToNumber(dayWords)
  const month = GREGORIAN_MONTHS[key(monthWord)]
  const year = wordsToNumber(yearWords)
  if (!Number.isInteger(day) || day < 1 || day > 31) return null
  if (!month) return null
  if (!Number.isInteger(year) || year < 1900 || year > 2200) return null
  const start = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
  const check = new Date(`${start}T00:00:00Z`)
  if (!Number.isFinite(check.getTime()) || check.getUTCDate() !== day) return null
  // The label is the month name as the statement wrote it: no normalising, no diacritics removed.
  const labelFrom = clause.indexOf('هو اول ايام شهر ') + 'هو اول ايام شهر '.length
  const labelTo = clause.indexOf(' لعام', labelFrom)
  const monthName = labelTo > labelFrom && index.length > from + labelTo - 1
    ? raw.slice(index[from + labelFrom], index[from + labelTo - 1] + 1)
    : declared[1]
  return { hy, hm, start, monthName, day, gregorianMonth: month, gregorianYear: year }
}
