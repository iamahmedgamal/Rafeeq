// The Play section's numbers, derived at view time from the reports the screen just fetched.
// Nothing here is a stored figure: if a report is missing the value is null, and null renders as an
// unread state or «مش متاح» — never as zero. A number typed into the JSX would be a lie two days later.
import { METRICS } from './playAnalyticsData'

export const PLAY_WINDOW_DAYS = 28
const DAY = /^\d{4}-\d{2}-\d{2}$/
const COUNTRY = /^(?:country|country\/region):\s*/i
const num = v => (Number.isFinite(v) ? v : null)
const day = v => (typeof v === 'string' && DAY.test(v) ? v : '')

const hasWorldwide = report => ((report.rows || []).some(row => row.scope === 'all reported') ? 1 : 0)

// The newest report wins, but a worldwide row beats a country-split file of the same day: the headline
// figures have to be the ones that are not a single market.
export function reportFor(reports, kind) {
  const list = (Array.isArray(reports) ? reports : []).filter(r => r && r.kind === kind && Array.isArray(r.rows))
  return list
    .sort((a, b) => String(a.through || '').localeCompare(String(b.through || '')) || hasWorldwide(a) - hasWorldwide(b))
    .at(-1) || null
}

// One scope only. Summing countries into a "total" is exactly the invented figure this screen avoids,
// so a segmented report is read one scope at a time.
export function scopeOf(report, prefer = 'all reported') {
  if (!report) return ''
  const scopes = [...new Set(report.rows.map(r => r.scope))]
  if (scopes.includes(prefer)) return prefer
  return scopes.length === 1 ? scopes[0] : ''
}

export function windowOf(report, days = PLAY_WINDOW_DAYS, prefer = 'all reported') {
  const scope = scopeOf(report, prefer)
  const rows = report ? report.rows.filter(r => r.scope === scope && day(r.date)).sort((a, b) => a.date.localeCompare(b.date)) : []
  const to = rows.at(-1)?.date || ''
  if (!to) return { scope, rows: [], from: '', to: '' }
  const from = new Date(Date.parse(to + 'T00:00:00Z') - (days - 1) * 86400000).toISOString().slice(0, 10)
  return { scope, rows: rows.filter(r => r.date >= from), from, to }
}

function sumOf(rows, key) {
  let total = 0
  let seen = false
  for (const row of rows) {
    const v = num(row.metrics?.[key])
    if (v !== null) {
      total += v
      seen = true
    }
  }
  return seen ? total : null
}

function latestOf(rows, key) {
  for (let i = rows.length - 1; i >= 0; i--) {
    const v = num(rows[i].metrics?.[key])
    if (v !== null) return { value: v, date: rows[i].date }
  }
  return null
}

// Play hides the worldwide average until an app has five ratings, so "no value" here is a real state,
// not a loading state.
export function ratingState(report) {
  if (!report) return { state: 'missing' }
  const value = latestOf(report.rows, 'totalRating') || latestOf(report.rows, 'dailyRating')
  return value ? { state: 'value', ...value } : { state: 'none' }
}

export function countryBreakdown(report) {
  if (!report) return []
  const totals = new Map()
  for (const row of report.rows) {
    if (!row || row.scope === 'all reported') continue
    const label = String(row.scope || '').replace(COUNTRY, '').trim()
    if (!label) continue
    const v = num(row.metrics?.installs)
    if (v === null) continue
    totals.set(label, (totals.get(label) || 0) + v)
  }
  return [...totals.entries()].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value)
}

export function playStamp(iso, lang = 'ar') {
  const ms = Date.parse(iso || '')
  if (!Number.isFinite(ms)) return ''
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Africa/Cairo', day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false,
  }).formatToParts(new Date(ms))
  const get = type => (parts.find(p => p.type === type) || {}).value || ''
  const label = lang === 'en' ? get('month') : AR_MONTH[get('month')] || get('month')
  return `${get('day')} ${label} ${get('year')} · ${get('hour')}:${get('minute')}`
}

const AR_MONTH = { Jan: 'يناير', Feb: 'فبراير', Mar: 'مارس', Apr: 'أبريل', May: 'مايو', Jun: 'يونيو', Jul: 'يوليو', Aug: 'أغسطس', Sep: 'سبتمبر', Oct: 'أكتوبر', Nov: 'نوفمبر', Dec: 'ديسمبر' }

const pct = v => (v === null ? null : (v * 100).toFixed(1) + '%')
// ISO dates inside an Arabic line need an LTR island, or the range reads backwards.
const ltr = text => (text ? '\u2066' + text + '\u2067' : '')
export const rangeLabel = (from, to) => (from && to ? ltr(`${from} → ${to}`) : '')

// Every card says which of four things it is: a number, a real "none", not fetched yet, or not
// obtainable. The three non-numbers are different facts and a screen that prints one of them for
// another is the reason a figure ends up looking wrong.
export const KPI = { value: 'value', none: 'none', unloaded: 'unloaded', unavailable: 'unavailable' }

export function buildPlaySection({ reports, loadedAt, status = 'idle', rafeeqUsers = null, releases = null, snapshot = null, reviews = null, reviewsState = 'unloaded', reviewsReadAt = '', reviewsWhy = '', lang = 'ar' } = {}) {
  const installs = reportFor(reports, 'installs')
  const store = reportFor(reports, 'store')
  const ratings = reportFor(reports, 'ratings')
  const sales = reportFor(reports, 'sales')
  const vitals = ['crash', 'anr', 'startup'].map(kind => reportFor(reports, kind)).filter(Boolean)

  const installsWindow = windowOf(installs)
  const storeWindow = windowOf(store)
  const rating = ratingState(ratings)
  const fetched = status !== 'idle' && status !== 'loading'
  const windowFoot = lang === 'en' ? `last ${PLAY_WINDOW_DAYS} days` : `آخر ${PLAY_WINDOW_DAYS} يوم`

  const missingInstalls = lang === 'en' ? 'The installs report is not loaded.' : 'تقرير التثبيتات مش محمّل.'
  const missingStore = lang === 'en' ? 'The store-listing report is not loaded.' : 'تقرير أداء صفحة المتجر مش محمّل.'
  const noRatingYet = lang === 'en' ? 'Play hides the average until the app has five ratings.' : 'جوجل مايعرضش الإجمالي قبل ٥ تقييمات.'

  // computed: true means we added it up ourselves from Google's daily rows, and the card says so.
  const tile = (key, label, value, { computed = false, foot = '', why = '', noneWhy = '' } = {}) => {
    if (!fetched) return { key, label, state: KPI.unloaded, why: lang === 'en' ? 'Reports have not been read yet.' : 'التقارير ما اتسحبتش لسه.' }
    if (value === null || value === undefined) return why ? { key, label, state: KPI.unavailable, why } : { key, label, state: KPI.none, why: noneWhy }
    return { key, label, state: KPI.value, value, computed, foot }
  }

  const kpis = [
    tile('installs', METRICS.installs[lang === 'en' ? 'en' : 'ar'], sumOf(installsWindow.rows, 'installs'), { computed: true, foot: windowFoot, why: missingInstalls }),
    tile('active', METRICS.active[lang === 'en' ? 'en' : 'ar'], latestOf(installsWindow.rows, 'active')?.value ?? null, { foot: latestOf(installsWindow.rows, 'active')?.date || '', why: missingInstalls }),
    tile('visitors', METRICS.visitors[lang === 'en' ? 'en' : 'ar'], sumOf(storeWindow.rows, 'visitors'), { computed: true, foot: windowFoot, why: missingStore }),
    tile('acquisitions', METRICS.acquisitions[lang === 'en' ? 'en' : 'ar'], sumOf(storeWindow.rows, 'acquisitions'), { computed: true, foot: windowFoot, why: missingStore }),
    tile('conversion', METRICS.conversion[lang === 'en' ? 'en' : 'ar'], pct(latestOf(storeWindow.rows, 'conversion')?.value ?? null), { foot: latestOf(storeWindow.rows, 'conversion')?.date || '', why: missingStore }),
    tile('rating', METRICS.totalRating[lang === 'en' ? 'en' : 'ar'], rating.state === 'value' ? rating.value.toFixed(2) + ' / 5' : null, {
      foot: rating.state === 'value' ? rating.date : '',
      why: rating.state === 'missing' ? (lang === 'en' ? 'The ratings report is not loaded.' : 'تقرير التقييمات مش محمّل.') : '',
      noneWhy: noRatingYet,
    }),
  ]

  const audience = installsWindow.rows
    .map(row => ({ x: row.date, y: num(row.metrics?.active) }))
    .filter(point => point.y !== null)

  // A country split can arrive in its own report file, so every installs report is read for it.
  const countries = (Array.isArray(reports) ? reports : []).filter(r => r && r.kind === 'installs').flatMap(countryBreakdown).reduce((acc, row) => {
    const found = acc.find(x => x.label === row.label)
    if (found) found.value += row.value
    else acc.push({ ...row })
    return acc
  }, []).sort((a, b) => b.value - a.value)

  const unavailable = []
  if (!installs) unavailable.push({ title: 'التثبيتات والأجهزة النشطة', why: 'تقرير التثبيتات مش محمّل. اضغط «تحديث يدوي» أو استورد CSV الأصلي من Play Console.' })
  if (!store) unavailable.push({ title: 'زوار صفحة المتجر ومعدل التحويل', why: 'تقرير أداء صفحة المتجر مش محمّل.' })
  if (!countries.length && installs) unavailable.push({ title: 'التوزيع بالدولة', why: 'التقرير المحمّل مش مقسّم بالدولة، فمفيش توزيع يتقرا. محتاج سحب تقرير التثبيتات مقسّم بـ country.' })
  if (rating.state !== 'value') unavailable.push({ title: 'متوسط التقييم', why: rating.state === 'none' ? 'جوجل مايعرضش الإجمالي غير لما التطبيق ياخد ٥ تقييمات على الأقل.' : 'تقرير التقييمات مش محمّل.' })
  if (!releases || !releases.length) unavailable.push({ title: 'حالة الإصدارات (اللي في المراجعة واللي لايف)', why: 'حالة المراجعة مش متاحة من أي API؛ اللي بيظهر هنا آخر قراءة من الكونسول.' })
  if (!sales) unavailable.push({ title: 'الإيرادات وARPPU والمشترين', why: 'مفيش تقرير مبيعات متاح للتطبيق.' })
  if (!vitals.length) unavailable.push({ title: 'الأعطال وANR وبدء التشغيل', why: 'تقارير Android vitals مش محمّلة (أو جوجل بيرجّع «البيانات غير متاحة» لتطبيق لسه صغير).' })

  return {
    lang,
    status,
    fetched,
    asOf: fetched && loadedAt ? playStamp(loadedAt, lang) : '',
    kpis,
    audience: audience.length ? audience : null,
    audienceFrom: installsWindow.from,
    audienceTo: installsWindow.to,
    audienceRange: rangeLabel(installsWindow.from, installsWindow.to),
    countries,
    countryScope: scopeOf(installs),
    rating,
    releases: Array.isArray(releases) ? releases : [],
    snapshot: snapshot || null,
    reviews: {
      state: reviewsState,
      rows: Array.isArray(reviews) ? reviews : [],
      readAt: reviewsReadAt ? playStamp(reviewsReadAt, lang) : '',
      why: reviewsWhy,
    },
    rafeeqUsers: Number.isFinite(rafeeqUsers) ? rafeeqUsers : null,
    unavailable,
  }
}
