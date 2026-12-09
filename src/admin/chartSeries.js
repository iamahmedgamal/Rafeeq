import { SUMMARY_CACHE_KEY, readCache } from './summaryModel.js'

// The charts can be fed from the server's per-day series instead of a client sample the panel often cannot load.
// Read from the summary the strip already fetched and cached, so the chart costs no extra request.
export const cachedSeries = (storage = typeof localStorage === 'undefined' ? null : localStorage) => {
  try {
    const raw = storage?.getItem(SUMMARY_CACHE_KEY)
    return raw ? (readCache(raw)?.series || null) : null
  } catch { return null }
}

// Same read, plus whether the series was counted over production rows only. A series without that marker was counted
// before environments were stamped and includes test traffic, and the chart says so.
export const cachedSeriesInfo = (storage = typeof localStorage === 'undefined' ? null : localStorage) => {
  try {
    const raw = storage?.getItem(SUMMARY_CACHE_KEY)
    const parsed = raw ? readCache(raw) : null
    if (parsed?.series) return { rows: parsed.series, prod: parsed.seriesEnv === 'prod', asOf: parsed.asOf || null }
    // No series and the server said the read failed: the caller shows that instead of treating it as "never stored".
    return parsed?.seriesUnreadable ? { rows: null, prod: false, asOf: parsed.asOf || null, unreadable: true } : null
  } catch { return null }
}

// A series is only usable for a range it actually covers. Half a range drawn as a whole one is a line that ends early
// and reads as activity stopping, so a short series falls back instead of being stretched.
export const seriesForRange = (series, days) => Array.isArray(series) && Number.isFinite(days) && days > 0 && series.length >= days ? series.slice(-days) : null

// Same shape the chart already takes: [{ x: '2026-12-02', y: 12 }].
export const seriesPoints = (rows, key) => (Array.isArray(rows) ? rows.map(row => ({ x: row.date, y: row[key] })) : [])
