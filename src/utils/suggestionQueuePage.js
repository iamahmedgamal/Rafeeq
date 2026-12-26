import { suggestionSubject } from './suggestions.js'

export const SUGGESTION_PAGE_SIZE = 50
export const SUGGESTION_STATUS_KEYS = ['pending', 'accepted', 'rejected', 'discarded']
export const LEGACY_SUGGESTIONS = 'legacy'

// Equality first and document ID cursor second: no composite createdAt index
// is required. A legacy scan is deliberate, page-bounded, and never automatic.
export function suggestionPagePlan(status, cursors = {}) {
  if (![...SUGGESTION_STATUS_KEYS, LEGACY_SUGGESTIONS].includes(status)) return []
  const sources = [{ source: 'suggestion', collection: 'suggestions', status: status === LEGACY_SUGGESTIONS ? null : status }]
  if (status === 'pending') sources.push({ source: 'barcode', collection: 'barcodeMisses', status: null })
  return sources.filter(item => cursors[item.source]?.more !== false).map(item => ({
    ...item, cursor: cursors[item.source]?.last || null, limit: SUGGESTION_PAGE_SIZE,
  }))
}
export function legacySuggestion(row) {
  return row?.status == null || row.status === ''
}

export function visibleSuggestionRows(rows, status, kind) {
  return (rows || []).filter(item =>
    (status === LEGACY_SUGGESTIONS ? item.source === 'suggestion' && legacySuggestion(item.row) : item.status === status) &&
    (kind === 'all' || item.kind === kind))
}

export function mergeSuggestionPages(prior, next) {
  const rows = new Map()
  for (const item of [...(prior || []), ...(next || [])]) rows.set(item.source + ':' + item.id, item)
  // Preserve every individually reviewable record; never collapse to a representative.
  const list = [...rows.values()].sort((a, b) => b.at - a.at)
  const groups = new Map()
  const keyOf = item => [item.row.type, item.row.target?.kind || '', suggestionSubject(item.row) || item.id, item.status].join('|')
  for (const item of list) {
    if (item.source !== 'suggestion') continue
    const key = keyOf(item)
    const group = groups.get(key) || { count: 0, uids: new Set() }
    group.count += 1; group.uids.add(String(item.row.uid || '')); groups.set(key, group)
  }
  return list.map(item => item.source !== 'suggestion' ? item : {
    ...item, same: groups.get(keyOf(item)).count, samePeople: groups.get(keyOf(item)).uids.size,
  })
}
