export const SCHOOL_SOURCE_TIMEOUT_MS = 12000
export const SCHOOL_MANAGED_LIMIT = 100

export async function readSchoolSource(read, timeout = SCHOOL_SOURCE_TIMEOUT_MS) {
  let timer
  try {
    const value = await Promise.race([
      Promise.resolve().then(read),
      new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('school-source-timeout')), timeout) })
    ])
    return { state: 'ready', value }
  } catch {
    return { state: 'failed', value: null }
  } finally { clearTimeout(timer) }
}

export function schoolBulkPayload(snapshot) {
  if (!snapshot.exists()) return { items: [], syncedAt: '' }
  const value = snapshot.data()
  const syncedAt = typeof value.syncedAt === 'string' ? value.syncedAt : ''
  const count = Number.isFinite(Number(value.count)) && value.count !== null && value.count !== '' ? Number(value.count) : null
  // The catalog now lives one school per document and this document carries the count. A document with no `items`
  // is a successful read that names the server's total, not a broken payload: treating it as invalid would put the
  // whole directory into a failed state the moment the catalog moved to one document per school.
  if (value.items === undefined || value.items === null) return { items: [], syncedAt, count }
  if (!Array.isArray(value.items) || value.items.some(item => !item || typeof item !== 'object' || Array.isArray(item))) {
    throw new Error('invalid-school-source')
  }
  return { items: value.items, syncedAt, count: count ?? value.items.length }
}

export function cachedSchoolPayload(raw) {
  try {
    const value = JSON.parse(raw)
    if (!Array.isArray(value?.items) || value.items.some(item => !item || typeof item !== 'object' || Array.isArray(item))) return { items: [], syncedAt: '' }
    return { items: value.items, syncedAt: typeof value.syncedAt === 'string' ? value.syncedAt : '' }
  } catch { return { items: [], syncedAt: '' } }
}

// Stable identities prevent duplicates if a school moves between pages during a live edit.
// Pagination is a current read, not a transaction-wide snapshot of the whole catalog.
export function mergeManagedSchoolPage(previous, next) {
  const rows = new Map(previous.map(row => [row.id, row]))
  for (const row of next) rows.set(row.id, row)
  return [...rows.values()]
}
