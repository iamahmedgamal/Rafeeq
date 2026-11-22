import { DAY, isoDay, toDate } from './analytics.js'
import { summarizeAiUsage } from './metricDefinitions.js'

// Same rolling window for the server aggregate and the explicitly labelled browser fallback.
export function summarizeAiWindow(logs, now = Date.now(), windowDays = 7) {
  if (!Array.isArray(logs)) return null
  const rows = logs.filter(row => {
    const date = toDate(row?.ts)
    return date && date.getTime() <= now && now - date.getTime() <= windowDays * DAY
  })
  const { ok: successCount, ...summary } = summarizeAiUsage(rows)
  const reasons = new Map(), byDay = new Map()
  for (const row of rows) {
    const day = isoDay(toDate(row.ts))
    byDay.set(day, (byDay.get(day) || 0) + 1)
    if (row.fallbackUsed === true) {
      const reason = String(row.reason || 'unknown').split(':')[0].slice(0, 40)
      reasons.set(reason, (reasons.get(reason) || 0) + 1)
    }
  }
  return { ...summary, successCount,
    geminiCount: rows.filter(row => row.ok === true && row.fallbackUsed === false).length,
    unknownOutcome: rows.filter(row => row.fallbackUsed !== true && !(row.fallbackUsed === false && typeof row.ok === 'boolean')).length,
    cache: rows.filter(row => row.cacheHit === true).length,
    errors: rows.filter(row => row.ok === false).length,
    reasons: Object.fromEntries(reasons), byDay: Object.fromEntries(byDay),
    windowDays, asOf: new Date(now).toISOString(), excludedRows: logs.length - rows.length, metricVersion: 2 }
}
