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

export function validAiUsageSummary(value) {
  const count=n=>Number.isSafeInteger(n)&&n>=0
  if(!value||value.metricVersion!==2||!count(value.total)||value.windowDays!==7||!Number.isFinite(Date.parse(value.asOf))||typeof value.partial!=='boolean'||!count(value.sampleLimit)||value.sampleLimit<1)return false
  if(!['successCount','geminiCount','unknownOutcome','fallback','cache','errors','latencySamples'].every(key=>count(value[key])&&value[key]<=value.total))return false
  if(value.latencySamples===0?value.avgMs!==null:typeof value.avgMs!=='number'||!Number.isFinite(value.avgMs)||value.avgMs<0)return false
  // The median and the slow share ride with the same samples, so they are validated against the same count: a server
  // that reports a median with no samples, or more slow answers than samples, is not a summary to print.
  if(value.latencySamples===0?value.medianMs!==null:(typeof value.medianMs!=='number'||!Number.isFinite(value.medianMs)||value.medianMs<0))return false
  if(!count(value.slow)||value.slow>value.latencySamples)return false
  return value.reasons&&typeof value.reasons==='object'&&!Array.isArray(value.reasons)&&Object.values(value.reasons).every(n=>count(n)&&n<=value.fallback)
}
