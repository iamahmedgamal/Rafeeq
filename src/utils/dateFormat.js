import { wt } from './worshipI18n.js'
// Egyptian date order everywhere: day / month / year, whatever the phone language is.
const ISO_DATE = /(?<![\d-])(\d{4})-(\d{2})-(\d{2})(?![\dT])/g

// The phone's own zone, used when a caller does not pass one. This used to be Cairo, which put
// everyone outside Egypt on Egypt's date.
function defaultZone() {
  try { return Intl.DateTimeFormat().resolvedOptions().timeZone || '' } catch { return '' }
}

export function dmy(value) {
  if (value === null || value === undefined) return value
  if (typeof value !== 'string') return value
  return value.replace(ISO_DATE, '$3/$2/$1')
}

// The calendar day where the phone is, as yyyy-mm-dd. Used for questions like "has this day gone?" that must
// answer in the reader's own day, not in UTC.
export function todayIso(now = new Date(), timeZone = defaultZone()) {
  try { return now.toLocaleDateString('en-CA', timeZone ? { timeZone } : undefined) } catch { return now.toLocaleDateString('en-CA') }
}

export function isoToDmy(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''))
  return m ? `${m[3]}/${m[2]}/${m[1]}` : ''
}

// Accepts d/m/yyyy typed with / . or -, returns yyyy-mm-dd for a real calendar day, else ''.
export function dmyToIso(text) {
  const m = /^(\d{1,2})[/.\-](\d{1,2})[/.\-](\d{4})$/.exec(String(text || '').trim())
  if (!m) return ''
  const d = +m[1], mo = +m[2], y = +m[3]
  const date = new Date(Date.UTC(y, mo - 1, d))
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== mo - 1 || date.getUTCDate() !== d) return ''
  return `${String(y).padStart(4, '0')}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`
}

// What a date field should say about what is typed in it (8 Dec, Ahmed): nothing while the text is still being
// typed or is a real day inside the caller's range, otherwise a short sentence the field shows under itself. The
// mask used to let 99/99/9999 sit in the box looking accepted.
export function dateFieldError(text, { min, max } = {}) {
  const typed = String(text || '')
  if (typed.length < 10) return ''
  const iso = dmyToIso(typed)
  if (!iso) return wt("تاريخ غير صحيح — اكتب يوم/شهر/سنة")
  if (min && iso < min) return wt("التاريخ لازم يكون من {date} أو بعده", {date: (isoToDmy(min))})
  if (max && iso > max) return wt("التاريخ لازم يكون حتى {date}", {date: (isoToDmy(max))})
  return ''
}

// Live masking while typing: digits only, slashes added after day and month.
export function maskDmy(raw) {
  const digits = String(raw || '').replace(/\D/g, '').slice(0, 8)
  if (digits.length <= 2) return digits
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`
}

// Zone the person is actually in: callers pass the prayer location's zone. An unknown or empty
// zone falls back to the phone's own zone, never to Cairo.
function displayZone(timeZone) {
  if (!timeZone) return undefined
  try { new Intl.DateTimeFormat('en', { timeZone }).format(0); return timeZone } catch { return undefined }
}

// Weekday name in Arabic for a moment, in the caller's zone (the phone's zone unless passed).
export function weekdayAr(value = new Date(), timeZone = defaultZone()) {
  const d = value instanceof Date ? value : new Date(value)
  if (!Number.isFinite(d.getTime())) return ''
  const zone = displayZone(timeZone)
  return new Intl.DateTimeFormat('ar-EG-u-nu-latn', { ...(zone ? { timeZone: zone } : {}), weekday: 'long' }).format(d)
}

// Arabic Hijri month names (1-12), the exact spellings Ahmed approved — the same list the prayer widget uses.
export const HIJRI_MONTHS_AR = ['محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة']

// Aladhan "DD-MM-YYYY" Hijri string → «23 جمادى الآخرة 1448». Passes the input through when unparseable.
export const HIJRI_MONTHS_EN = ['Muharram', 'Safar', 'Rabi al-Awwal', 'Rabi al-Thani', 'Jumada al-Ula', 'Jumada al-Akhira', 'Rajab', 'Shaban', 'Ramadan', 'Shawwal', 'Dhu al-Qidah', 'Dhu al-Hijjah']

// The same day in Latin script for the English UI: «19 Rajab 1448». It reads the same Aladhan string the Arabic
// helper reads, so both shells print the day the app resolved and only the script differs (28 Dec 2026).
export function hijriApiToWordsEn(str = '') {
  const m = /^(\d{1,2})-(\d{1,2})-(\d{4})$/.exec(String(str || '').trim())
  if (!m) return String(str || '')
  const name = HIJRI_MONTHS_EN[Number(m[2]) - 1]
  return name ? `${Number(m[1])} ${name} ${m[3]}` : String(str || '')
}

export function hijriApiToWords(str = '') {
  const m = /^(\d{1,2})-(\d{1,2})-(\d{4})$/.exec(String(str || '').trim())
  if (!m) return String(str || '')
  const name = HIJRI_MONTHS_AR[Number(m[2]) - 1]
  return name ? `${Number(m[1])} ${wt(name)} ${m[3]}` : String(str || '')
}

// Hijri date in words with Latin digits, no era suffix, in the caller's zone (the phone's zone unless passed; the
// Umm al-Qura calendar from the device may differ by a day from the Egyptian sighting).
export function hijriWords(value = new Date(), timeZone = defaultZone()) {
  const d = value instanceof Date ? value : new Date(value)
  if (!Number.isFinite(d.getTime())) return ''
  const zone = displayZone(timeZone)
  try { return new Intl.DateTimeFormat('ar-EG-u-ca-islamic-umalqura-nu-latn', { ...(zone ? { timeZone: zone } : {}), day: 'numeric', month: 'long', year: 'numeric' }).format(d).replace(/\s*هـ\s*$/, '') } catch { return '' }
}

// One countdown format for home and the prayer tab: «متبقي 39 د», «متبقي 2 س و 12 د», «متبقي 3 س».
// The prayer card's timer. Always eight characters, HH:MM:SS, Western digits, never localised: the screen shows a
// clock, the a11y label carries the words (remainingAr). Capped at 23:59:59 because no prayer is further away.
export function remainingClock(ms){
  const total=Math.min(23*3600+59*60+59, Math.max(0, Math.ceil((Number(ms)||0)/1000)))
  const h=Math.floor(total/3600), m=Math.floor((total%3600)/60), s=total%60
  const two=n=>String(n).padStart(2,'0')
  return `${two(h)}:${two(m)}:${two(s)}`
}

export function remainingAr(totalMinutes){
  const t=Math.max(0,Math.floor(Number(totalMinutes)||0))
  const h=Math.floor(t/60),m=t%60
  if(!h)return wt("متبقي {m} د", {m: (m)})
  return m?wt("متبقي {h} س و {m} د", {h: (h), m: (m)}):wt("متبقي {h} س", {h: (h)})
}

function isoParts(value) {
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return null
    return [value.getFullYear(), value.getMonth() + 1, value.getDate()]
  }
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value || ''))
  if (!m) return null
  const y = +m[1], mo = +m[2], d = +m[3]
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return null
  return [y, mo, d]
}

const AR_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر']

export function arDate(value, lang = 'ar') {
  // A day may arrive as yyyy-mm-dd from the data, or already as dd/mm/yyyy from a field someone typed. Both are
  // the same day and the reader sees the same words; only the shape of the input differs.
  const typed = typeof value === 'string' && value.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)
  const p = isoParts(value) || (typed ? [+typed[3], +typed[2], +typed[1]] : null)
  if (!p) return value
  const [y, mo, d] = p
  return `${d} ${(lang === 'en' ? EN_MONTHS : AR_MONTHS)[mo - 1]} ${y}`
}

// «9 ديسمبر 2026، 8:02 ص» — the same moment dmyTime printed as 09/12/2026 8:02 ص, in words, in the caller's zone.
// A numeric 09/12/2026 is read as September by half the people who see it, and the panel is Arabic.
const EN_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

export function arDateTime(value, { time = true, year = true, timeZone = defaultZone(), lang = 'ar' } = {}) {
  if (value === null || value === undefined || value === '') return ''
  const d = value instanceof Date ? value : new Date(value)
  if (!Number.isFinite(d.getTime())) return ''
  const zone = displayZone(timeZone)
  const stamp = zone ? { timeZone: zone } : {}
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { ...stamp, day: 'numeric', month: 'numeric', year: 'numeric' }).formatToParts(d).map(part => [part.type, part.value]))
  const day = Number(parts.day), month = (lang === 'en' ? EN_MONTHS : AR_MONTHS)[Number(parts.month) - 1]
  if (!day || !month) return ''
  const date = `${day} ${month}${year ? ' ' + parts.year : ''}`
  if (!time) return date
  return lang === 'en' ? `${date}, ${d.toLocaleTimeString('en-US', { ...stamp, hour: 'numeric', minute: '2-digit' })}` : `${date}، ${d.toLocaleTimeString('ar-EG-u-nu-latn', { ...stamp, hour: 'numeric', minute: '2-digit' })}`
}

export function arTime(value) {
  let h, mi
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return value
    h = value.getHours(); mi = value.getMinutes()
  } else {
    const m = /^(\d{1,2}):(\d{2})/.exec(String(value || '').trim())
    if (!m) return value
    h = +m[1]; mi = +m[2]
  }
  if (h > 23 || mi > 59) return value
  const suffix = h < 12 ? wt("ص") : wt("م")
  const hour12 = h % 12 === 0 ? 12 : h % 12
  return `${hour12}:${String(mi).padStart(2, '0')} ${suffix}`
}
