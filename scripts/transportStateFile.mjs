// The transport pipeline's state file: the one record that survives a refused publish.
//
// Why a separate file and not a field inside the index: the index only reaches `main` when the snapshot gate passes,
// and it reaches `transport-data` when the gate refuses. The clock reads what `main` serves. So on the one path that
// matters - the gate refusing - every field written into the index was invisible to the clock, the attempt counter
// never accumulated, and a day that kept failing was retried forever. That is the deadlock the counter exists to
// prevent, and it was re-created by where the counter was stored.
//
// This file is not day data. It is the record of what the pipeline tried: how many times each day has been read, which
// origins never answered, which days were never published at all, and what the last guard run found. Committing it on
// both paths does not break "the gate publishes the day", because it publishes no prices.
//
// Shape:
// {
//   schemaVersion: 1,
//   updatedAt: '2026-12-29T05:00:00.000Z',
//   days: { '2026-12-29': { attempts, lastAt, baselineSize, complete, rows, missingCount, missing: [...] } },
//   missedDays: ['2026-12-27', ...],
//   dataThrough: '2026-12-28',          // the newest travel day the published index actually serves
//   todayCairo: '2026-12-29',           // the day it is in Cairo, so a surface can compare without its own clock
//   guard: { failedAt, gaps: [...] }    // the last transport-guard failure, so it is not only in the Actions tab
// }
import fs from 'node:fs'
import path from 'node:path'

export const STATE_PATH = 'public/data/transport-read-state.json'
const KEEP_DAYS = 14

export function readState(file = STATE_PATH) {
  try {
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8'))
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return { schemaVersion: 1, updatedAt: '', days: {}, missedDays: [], dataThrough: '', todayCairo: '', ...parsed }
    }
  } catch { /* a missing or unreadable file is an empty state, never a reason to stop the run */ }
  return { schemaVersion: 1, updatedAt: '', days: {}, missedDays: [], dataThrough: '', todayCairo: '', guard: null }
}

export function writeState(state, file = STATE_PATH) {
  const days = state.days && typeof state.days === 'object' ? state.days : {}
  const kept = {}
  for (const day of Object.keys(days).sort().slice(-KEEP_DAYS)) kept[day] = days[day]
  const next = {
    ...state,
    schemaVersion: 1,
    updatedAt: new Date().toISOString(),
    days: kept,
    missedDays: [...new Set((state.missedDays || []).filter(Boolean))].sort().slice(-120)
  }
  fs.mkdirSync(path.dirname(file) || '.', { recursive: true })
  fs.writeFileSync(file, JSON.stringify(next, null, 1) + '\n')
  return next
}
