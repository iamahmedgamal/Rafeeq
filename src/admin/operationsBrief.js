// A report describes a fixed Cairo window and only production aggregates.
// Never label a partial period, a stale trailing bucket, or missing counts as a full week.
const dayMs = 86400000
const dateFormat = new Intl.DateTimeFormat('en', {
  timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit'
})
const cairoDay = date => {
  const parts = dateFormat.formatToParts(date)
  return ['year','month','day'].map(type => parts.find(part => part.type === type).value).join('-')
}
const count = value => Number.isSafeInteger(value) && value >= 0
const dateKey = ms => new Date(ms).toISOString().slice(0, 10)
export function weeklyReport(series, now = Date.now()) {
  if (!series?.prod || !Array.isArray(series.rows) || !Number.isFinite(new Date(series.asOf).getTime()) || !Number.isFinite(series.asOf) || series.asOf > now) return null
  const today = Date.parse(cairoDay(new Date(now)) + 'T00:00:00Z')
  if (!Number.isFinite(today) || cairoDay(new Date(series.asOf)) !== dateKey(today)) return null
  // The server retains the previous series when its new read fails. Without today's
  // trailing bucket, yesterday could be the previous run's unfinished day.
  const dates = Array.from({length:8}, (_,i) => dateKey(today - (7-i)*dayMs))
  if (dates.some(key => series.rows.filter(row => row?.date === key).length !== 1)) return null
  const rows = dates.slice(0,7).map(key => series.rows.find(row => row?.date === key))
  if (!rows.every(row => count(row.events) && count(row.firstOpens))) return null
  const sum = key => rows.reduce((n,row) => n + row[key],0)
  const events = sum('events'), firstOpens = sum('firstOpens')
  if (!count(events) || !count(firstOpens)) return null
  return { from: dates[0], to: dates[6], events, firstOpens,
    peak: events ? rows.reduce((a,b) => b.events > a.events ? b : a).date : null }
}

export function allowance(used, limit, next = 0) {
  if (!/^\d+$/.test(used) || !/^\d+$/.test(limit) || !count(+used) || !count(+limit) || !+limit || !count(next)) return null
  const remaining = Math.max(0, +limit - +used)
  const status = !remaining ? 'exhausted' : next >= remaining ? 'risk' : +used / +limit >= 0.8 ? 'near' : 'ok'
  return { remaining, status }
}

// Count page rows separately from aggregation calls. Index entries, listeners,
// variable backend work and actual billable reads cannot be inferred here.
export function pagePlan(sources, pageSize, eventsLimit = 0) {
  const pages = new Set(['profiles','users','payments','subs','ai'])
  let rows = eventsLimit, aggregations = 0
  for (const source of new Set(sources)) {
    if (pages.has(source)) rows += pageSize
    if (source === 'settings') rows++
    if (source === 'usersTotal' || source === 'subsCount') aggregations++
  }
  return { rows, aggregations }
}

export function batchCollisions(rows) {
  const byCode = new Map()
  if (!Array.isArray(rows) || rows.length > 60) return []
  rows.forEach((row,i) => {
    const raw = String(row?.gtin ?? '').trim().replace(/[٠-٩۰-۹]/g,ch=>String(ch.charCodeAt(0)&15))
    if (!/^(?:\d{8}|\d{12,14})$/.test(raw)) return
    const key = raw.padStart(14, '0')
    if (!byCode.has(key)) byCode.set(key, [])
    byCode.get(key).push(i+1)
  })
  return [...byCode.values()].filter(indices => indices.length > 1)
}

// Share only the first overview cycle's ticket count, while it is fresh.
// A manual refresh must always get a new count. A failed mount cannot mask a recovery.
export function takeOpeningRead(slot, now, ttl) {
  const first = slot.current
  slot.current = null
  return first && now >= first.at && now - first.at < ttl ? first.request : null
}

export function recordProbe(previous, key, ok, at) {
  if (!count(at) || !at || typeof ok !== 'boolean') return previous
  const row = previous[key] || { pass: null, fail: null, consecutive: 0 }
  if (at < Math.max(row.pass || 0, row.fail || 0)) return previous
  return { ...previous, [key]: { ...row, [ok ? 'pass' : 'fail']: at,
    consecutive: ok ? 0 : row.consecutive + 1 } }
}

// Compare two administrator-supplied, aggregate-only reports. Reject unknown
// fields instead of retaining file contents, user identifiers or search text.
export const SECTION_IDS = ['services','transit','worship','community','vault','schools','bills',
  'expenses','abroad','emergency','goals','products','cards','inbox','profile','suggest','ask']
const plain = value => value && typeof value === 'object' && !Array.isArray(value)
const exact = (value, keys) => plain(value) && Object.keys(value).length === keys.length &&
  keys.every(key => Object.hasOwn(value,key))
const rate = (part, whole) => whole > 0 ? Math.round(1000 * part / whole) / 10 : null
const validDay = date => typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date) &&
  Number.isFinite(Date.parse(date)) && dateKey(Date.parse(date)) === date
export function aggregateInsights(raw, now = Date.now()) {
  if (!exact(raw, ['from','to','env','sections','cohorts','funnel','versions']) || raw.env !== 'prod' ||
    !validDay(raw.from) || !validDay(raw.to) || raw.from > raw.to || raw.to >= cairoDay(new Date(now))) return null
  if (!Array.isArray(raw.sections) || !raw.sections.length || raw.sections.length > SECTION_IDS.length ||
    !Array.isArray(raw.versions) || raw.versions.length > 50 || !exact(raw.cohorts,['1','7','30'])) return null
  const seen = new Set(), sections = []
  for (const item of raw.sections) {
    if (!exact(item,['id','opens','quickExits','misses']) || !SECTION_IDS.includes(item.id) || seen.has(item.id) ||
        !count(item.opens) || !count(item.quickExits) || item.quickExits > item.opens || !count(item.misses)) return null
    seen.add(item.id)
    sections.push({...item, exitRate: rate(item.quickExits,item.opens)})
  }
  const retention = []
  for (const day of [1,7,30]) {
    const cohort = raw.cohorts[day]
    if (!exact(cohort,['eligible','returned']) || !count(cohort.eligible) || !count(cohort.returned) ||
      cohort.returned > cohort.eligible) return null
    retention.push({day,...cohort, percent:rate(cohort.returned,cohort.eligible)})
  }
  function funnel(v) {
    return exact(v,['registered','activated','pro']) && count(v.registered) && count(v.activated) && count(v.pro) &&
      v.registered >= v.activated && v.activated >= v.pro ?
      {...v, activation:rate(v.activated,v.registered), conversion:rate(v.pro,v.activated)} : null
  }
  const overall = funnel(raw.funnel), versions = []
  if (!overall) return null
  for (const version of raw.versions) {
    if (!exact(version,['version','funnel']) || typeof version.version !== 'string' ||
      !/^\d{1,4}\.\d{1,4}\.\d{1,4}(?:-build\d{1,8})?$/.test(version.version) || seen.has(version.version)) return null
    const result = funnel(version.funnel)
    if (!result) return null
    seen.add(version.version)
    versions.push({version:version.version,...result})
  }
  for (const key of ['registered','activated','pro']) {
    if (versions.reduce((sum,v) => sum+v[key],0) > overall[key]) return null
  }
  return { from:raw.from, to:raw.to, sections:sections.sort((a,b) => b.opens-a.opens), retention, overall, versions }
}
