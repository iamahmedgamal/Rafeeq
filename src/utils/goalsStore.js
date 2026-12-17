// Life goals («أهدافك»). Local only: nothing here talks to a server.
export const GOALS_KEY = 'rafeeq_life_goals_v1'
/** Per-row deletion tombstones, the same key and shape the native app writes
 *  (GoalsStore.DELETED_KEY), and the same pattern as expenses
 *  (EXPENSES_DELETED_KEY): a JSON array of {"id","deletedAt"}. A goal
 *  deleted here stays deleted when another device's copy is restored back
 *  into the local list. Ids are unique per goal (re-adding mints a new
 *  id), so a tombstone wins for its id. */
export const GOALS_DELETED_KEY = 'rfq_goals_deleted_v1'

const store = storage => storage || (typeof localStorage !== 'undefined' ? localStorage : null)

/** Deleted goal ids with their deletion millis. An unreadable sidecar means no tombstones known. */
export function goalTombstones(storage) {
  try {
    const rows = JSON.parse(store(storage)?.getItem(GOALS_DELETED_KEY) || '[]')
    const out = new Map()
    for (const row of Array.isArray(rows) ? rows : []) {
      if (row && typeof row.id === 'string' && row.id) {
        const at = Number(row.deletedAt)
        out.set(row.id, Math.max(out.get(row.id) || 0, Number.isFinite(at) ? at : 0))
      }
    }
    return out
  } catch { return new Map() }
}

/** Records id as deleted at nowMillis in the sidecar. Keeps the newest stamp per id. */
export function recordGoalDeletion(id, storage, nowMillis = Date.now()) {
  const st = store(storage)
  if (!st || !id) return false
  try {
    const next = goalTombstones(st)
    next.set(String(id), Math.max(next.get(String(id)) || 0, Number(nowMillis) || 0))
    st.setItem(GOALS_DELETED_KEY, JSON.stringify(
      [...next.entries()].sort((a, b) => a[1] - b[1]).map(([rowId, deletedAt]) => ({ id: rowId, deletedAt }))
    ))
    return true
  } catch { return false }
}

export function withoutDeletedGoals(rows, storage) {
  const deleted = goalTombstones(storage)
  const list = Array.isArray(rows) ? rows : []
  return deleted.size ? list.filter(x => x && !deleted.has(x.id)) : list
}

/** Deletes goal id: tombstone first, then the filtered list for the caller to persist. */
export function deleteGoal(rows, id, storage, nowMillis = Date.now()) {
  recordGoalDeletion(id, storage, nowMillis)
  return withoutDeletedGoals((Array.isArray(rows) ? rows : []).filter(x => x && x.id !== id), storage)
}

export function loadGoals(storage) {
  try {
    const v = JSON.parse(store(storage)?.getItem(GOALS_KEY) || '[]')
    return withoutDeletedGoals(Array.isArray(v) ? v.filter(x => x && typeof x === 'object') : [], storage)
  } catch { return [] }
}

export function saveGoals(rows, storage) {
  const st = store(storage)
  if (!st) return false
  try {
    st.setItem(GOALS_KEY, JSON.stringify(withoutDeletedGoals(rows, st)))
    return true
  } catch { return false }
}
