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

// The four figures Play reports directly, plus the two store-listing ones. Each carries the window it
// was summed over so the number can never be read as an all-time total.
export function buildPlaySection({ reports, loadedAt, status = 'idle', rafeeqUsers = null, releases = null, snapshot = null, lang = 'ar' } = {}) {
  const installs = reportFor(reports, 'installs')
  const store = reportFor(reports, 'store')
  const ratings = reportFor(reports, 'ratings')
  const sales = reportFor(reports, 'sales')
  const vitals = ['crash', 'anr', 'startup'].map(kind => reportFor(reports, kind)).filter(Boolean)

  const installsWindow = windowOf(installs)
  const storeWindow = windowOf(store)
  const rating = ratingState(ratings)
  const loaded = status !== 'loading' && Boolean(loadedAt)

  const kpis = [
    {
      key: 'installs',
      label: METRICS.installs[lang === 'en' ? 'en' : 'ar'],
      value: sumOf(installsWindow.rows, 'installs'),
      foot: installsWindow.to ? (lang === 'en' ? `last ${PLAY_WINDOW_DAYS} days` : `آخر ${PLAY_WINDOW_DAYS} يوم`) : '',
    },
    {
      key: 'active',
      label: METRICS.active[lang === 'en' ? 'en' : 'ar'],
      value: latestOf(installsWindow.rows, 'active')?.value ?? null,
      foot: latestOf(installsWindow.rows, 'active')?.date || '',
    },
    {
      key: 'visitors',
      label: METRICS.visitors[lang === 'en' ? 'en' : 'ar'],
      value: sumOf(storeWindow.rows, 'visitors'),
      foot: storeWindow.to ? (lang === 'en' ? `last ${PLAY_WINDOW_DAYS} days` : `آخر ${PLAY_WINDOW_DAYS} يوم`) : '',
    },
    {
      key: 'acquisitions',
      label: METRICS.acquisitions[lang === 'en' ? 'en' : 'ar'],
      value: sumOf(storeWindow.rows, 'acquisitions'),
      foot: storeWindow.to ? (lang === 'en' ? `last ${PLAY_WINDOW_DAYS} days` : `آخر ${PLAY_WINDOW_DAYS} يوم`) : '',
    },
    {
      key: 'conversion',
      label: METRICS.conversion[lang === 'en' ? 'en' : 'ar'],
      value: pct(latestOf(storeWindow.rows, 'conversion')?.value ?? null),
      foot: latestOf(storeWindow.rows, 'conversion')?.date || '',
    },
    {
      key: 'rating',
      label: METRICS.totalRating[lang === 'en' ? 'en' : 'ar'],
      value: rating.state === 'value' ? rating.value.toFixed(2) + ' / 5' : rating.state === 'none' ? 'مفيش تقييم' : null,
      foot: rating.state === 'value' ? rating.date : '',
    },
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
  if (rating.state !== 'value') unavailable.push({ title: 'متوسط التقييم', why: rating.state === 'none' ? 'Play مايعرضش الإجمالي غير لما التطبيق ياخد ٥ تقييمات على الأقل.' : 'تقرير التقييمات مش محمّل.' })
  if (!releases || !releases.length) unavailable.push({ title: 'حالة الإصدارات (اللي في المراجعة واللي لايف)', why: 'Play Developer Reporting API مايوفّرش حالة المراجعة أو الإصدار؛ دي بتتقرا من Play Console بس.' })
  if (!sales) unavailable.push({ title: 'الإيرادات وARPPU والمشترين', why: 'مفيش تقرير مبيعات متاح للتطبيق.' })
  if (!vitals.length) unavailable.push({ title: 'الأعطال وANR وبدء التشغيل', why: 'تقارير Android vitals مش محمّلة (أو Play بيرجّع «البيانات غير متاحة» لتطبيق لسه صغير).' })

  return {
    lang,
    status,
    loaded,
    asOf: loaded ? playStamp(loadedAt, lang) : '',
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
    rafeeqUsers: Number.isFinite(rafeeqUsers) ? rafeeqUsers : null,
    unavailable,
  }
}
