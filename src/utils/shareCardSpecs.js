// Pure builders for shareable info cards. No DOM, no personal data: only public values passed in.
// A spec is { tag, title, subtitle, rows:[{label,value,hint?}], footnote }.
import { rateSourceNote } from './rateSourceNote.js'
import { SITE_ORIGIN } from '../site/siteOrigin.js'

export const MAX_ROWS = 9
const clean = v => String(v ?? '').replace(/\s+/g, ' ').trim()
const TIME = /^(\d{1,2}):(\d{2})$/

export function time12(value) {
  const m = TIME.exec(clean(value))
  if (!m) return ''
  const h = Number(m[1]), min = Number(m[2])
  if (h > 23 || min > 59) return ''
  return `${h % 12 === 0 ? 12 : h % 12}:${m[2]} ${h < 12 ? 'ص' : 'م'}`
}

export const PRAYER_LABELS = [['fajr', 'الفجر'], ['sunrise', 'الشروق'], ['dhuhr', 'الظهر'], ['asr', 'العصر'], ['maghrib', 'المغرب'], ['isha', 'العشاء']]

// times: { fajr:'04:52', sunrise:..., dhuhr, asr, maghrib, isha } (24h "HH:mm"). place: optional city name only.
export function prayerCardSpec({ times = {}, dateLabel = '', place = '' } = {}) {
  const rows = PRAYER_LABELS.map(([k, label]) => ({ label, value: time12(times[k]) })).filter(r => r.value)
  return {
    tag: 'مواعيد الصلاة',
    title: clean(dateLabel) || 'مواعيد الصلاة النهاردة',
    subtitle: clean(place),
    rows,
    footnote: 'المواعيد بتقريب الدقيقة، اتأكد من مسجد منطقتك.',
  }
}

// rows: [{label:'دولار أمريكي', value:'48.50 ج.م', hint?:'شراء'}]; asOf: display string; source: short text.
export function pricesCardSpec({ title = 'الأسعار النهاردة', rows = [], asOf = '', source = '' } = {}) {
  const list = rows.map(r => ({ label: clean(r?.label), value: clean(r?.value), hint: clean(r?.hint) })).filter(r => r.label && r.value)
  return {
    tag: 'الأسعار',
    title: clean(title),
    subtitle: [clean(asOf) && `آخر تحديث: ${clean(asOf)}`, clean(source) && `المصدر: ${clean(source)}`].filter(Boolean).join(' · '),
    rows: list,
    footnote: 'أسعار استرشادية وبتتغير خلال اليوم.',
  }
}

// Steps for a government paper / procedure. steps: string[]
export function stepsCardSpec({ title = '', steps = [], source = '' } = {}) {
  return {
    tag: 'خطوات',
    title: clean(title),
    subtitle: clean(source) && `المصدر: ${clean(source)}`,
    rows: steps.map(clean).filter(Boolean).map((s, i) => ({ label: s, value: String(i + 1), numbered: true })),
    footnote: 'راجع الجهة الرسمية قبل ما تروح، الإجراءات بتتغير.',
  }
}

// One train result: number, route, day, departure/arrival/duration, then the class fares
// exactly as the booking answer printed them. Seats are not put on the card: they change
// by the minute and a shared screenshot would state them as fact long after.
export function trainCardSpec({ no = '', from = '', to = '', dateLabel = '', depart = '', arrive = '', duration = '', classes = [] } = {}) {
  const rows = []
  if (clean(depart)) rows.push({ label: 'قيام', value: clean(depart) })
  if (clean(arrive)) rows.push({ label: 'وصول', value: clean(arrive) })
  if (clean(duration)) rows.push({ label: 'المدة', value: clean(duration) })
  for (const row of Array.isArray(classes) ? classes : []) {
    const label = clean(row?.label || row?.name)
    const value = clean(row?.value || row?.fare)
    if (label && value) rows.push({ label, value })
  }
  const route = [clean(from), clean(to)].filter(Boolean).join(' ← ')
  return {
    tag: 'قطار',
    title: [clean(no) && `قطار ${clean(no)}`, route].filter(Boolean).join(' · '),
    subtitle: clean(dateLabel),
    rows,
    footnote: 'المقاعد والأسعار ممكن تتغير، اتأكد وقت الحجز من موقع سكك حديد مصر.',
  }
}

// The text that travels with the image: the result in words, then the generic
// download link. Public data only — the spec itself holds nothing personal.
export function specShareText(spec) {
  const v = validateSpec(spec)
  if (!v.ok) return ''
  const s = v.spec
  const lines = [`*${clean(s.title)}* — رفيق`]
  if (clean(s.subtitle)) lines.push(clean(s.subtitle))
  for (const row of s.rows) {
    if (row.numbered) lines.push(`${clean(row.value)}. ${clean(row.label)}`)
    else if (clean(row.value)) lines.push(`${clean(row.label)}: ${clean(row.value)}`)
    else lines.push(clean(row.label))
  }
  if (s.truncated) lines.push('والباقي جوه التطبيق')
  lines.push(`حمّل رفيق مجانًا: ${SITE_ORIGIN}/`)
  return lines.join('\n')
}

// Returns {ok, spec, reason}. A card with no rows or no title is never rendered.
export function validateSpec(spec) {
  if (!spec || typeof spec !== 'object') return { ok: false, reason: 'empty' }
  if (!clean(spec.title)) return { ok: false, reason: 'no-title' }
  const rows = Array.isArray(spec.rows) ? spec.rows.filter(r => clean(r?.label)) : []
  if (!rows.length) return { ok: false, reason: 'no-rows' }
  return { ok: true, spec: { ...spec, rows: rows.slice(0, MAX_ROWS), truncated: rows.length > MAX_ROWS } }
}

// "d/M h:mm ص" in Cairo time, or '' for a bad date.
export function cairoStamp(iso) {
  const t = Date.parse(iso)
  if (!Number.isFinite(t)) return ''
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', day: 'numeric', month: 'numeric', hour: 'numeric', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(t)).map(x => [x.type, x.value]))
  return `${p.day}/${p.month} ${time12(`${p.hour}:${p.minute}`)}`
}

const money = n => n.toLocaleString('en-US', { maximumFractionDigits: 2 })
// Same slugs, labels and unit rule as LocalGold.jsx / localGoldPreparation.js (pound unit is 'EGP', karats are 'EGP/g').
const GOLD_ORDER = [['gold-pound', 'الجنيه الدهب', 'EGP'], ['gold-24k', 'عيار 24', 'EGP/g'], ['gold-21k', 'عيار 21', 'EGP/g'], ['gold-18k', 'عيار 18', 'EGP/g']]
const FX_ORDER = [['USD', 'دولار أمريكي'], ['EUR', 'يورو']]

// Uses only values the app already holds:
//  rates: the exchange snapshot (rates.rates = EGP per unit, CBE sell; rates.effectiveAt = per-currency time; rates.updatedAt),
//  gold: the LocalGold snapshot ({rows:[{slug,unit,observedAt,sellers:[{name,sell}]}]}), iSagha sell like LocalGold.jsx.
// Missing, invalid, wrong-unit or non-iSagha values are skipped, never guessed.
export function appPricesCardSpec({ rates = null, gold = null, goldStale = false, fxStale = false } = {}) {
  const rows = []
  const stamps = []
  const fx = rates?.rates
  for (const [code, label] of FX_ORDER) {
    const v = fx?.[code]
    if (typeof v === 'number' && Number.isFinite(v) && v > 0) {
      rows.push({ label, value: `${v.toFixed(2)} ج.م` })
      const t = Date.parse(rates?.effectiveAt?.[code] || rates?.updatedAt)
      if (Number.isFinite(t)) stamps.push(t)
    }
  }
  let goldCount = 0
  for (const [slug, label, unit] of GOLD_ORDER) {
    const row = Array.isArray(gold?.rows) ? gold.rows.find(r => r?.slug === slug) : null
    const sell = row?.sellers?.find?.(s => s?.name === 'iSagha')?.sell
    if (row && row.unit === unit && typeof sell === 'number' && Number.isFinite(sell) && sell > 0) {
      rows.push({ label: `${label} (${unit === 'EGP/g' ? 'للجرام' : 'للجنيه'})`, value: `${money(sell)} ج.م` })
      goldCount++
      if (Number.isFinite(Date.parse(row.observedAt))) stamps.push(Date.parse(row.observedAt))
    }
  }
  const oldest = stamps.length ? new Date(Math.min(...stamps)).toISOString() : ''
  const hasFx = rows.length > goldCount
  const note = []
  // The FX line says what the numbers actually are: the snapshot's own source decides the wording, and a source
  // this app does not know gets no claim at all rather than the central-bank sentence.
  const fxNote = hasFx ? rateSourceNote(rates) : null
  if (fxNote) note.push(fxNote.template.replace('{delay}', String(fxNote.delayMinutes)).replace('{time}', cairoStamp(rates?.updatedAt || oldest)))
  // A snapshot with no recognisable source still gets a line, but one that claims nothing about where it came from.
  else if (hasFx) note.push('الدولار واليورو: أسعار استرشادية.')
  if (goldCount) note.push('الدهب: بيع استرشادي، ما يشملش المصنعية والدمغة.')
  return {
    tag: 'الأسعار',
    title: 'الدولار واليورو والدهب النهاردة',
    subtitle: [cairoStamp(oldest) && `آخر تحديث: ${cairoStamp(oldest)}`, (goldStale || fxStale) && 'آخر بيانات متاحة', goldCount > 0 && 'الدهب: آي صاغة عبر دليلك'].filter(Boolean).join(' · '),
    rows,
    footnote: note.length ? note : 'أسعار استرشادية وبتتغير خلال اليوم.',
  }
}
