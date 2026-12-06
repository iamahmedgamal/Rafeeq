// Reads the hosted month file into the key the app already merges, so a month Dar al-Ifta announced (or one we
// set by hand) reaches an installed app without a release.
//
// The file is ours, never the authority's: the app asks our server for one small JSON and stores the rows.
// Whatever comes back is re-validated here, so a malformed or hostile payload can only ever be dropped — it
// cannot move a date, because every row has to survive normalizeMonthRow before it is stored.
import { HIJRI_MONTHS_KEY, mergeMonthRows } from './hijriMonths.js'
import { apiUrl } from './apiBase.js'

export function rowsFromPayload(payload) {
  const rows = mergeMonthRows(payload?.rows)
  return rows.length ? rows : null
}

// Returns { updated, rows } — updated is false when the file had nothing usable, and the stored rows are left
// exactly as they were rather than being replaced with an empty list.
export async function syncEgyptMonths({ fetchImpl = typeof fetch === 'function' ? fetch : null, storage = typeof localStorage !== 'undefined' ? localStorage : null } = {}) {
  if (!fetchImpl || !storage) return { updated: false, rows: null }
  try {
    const response = await fetchImpl(apiUrl('/api/account?action=hijri_months'), { headers: { accept: 'application/json' } })
    if (!response.ok) return { updated: false, rows: null }
    const rows = rowsFromPayload(await response.json())
    if (!rows) return { updated: false, rows: null }
    storage.setItem(HIJRI_MONTHS_KEY, JSON.stringify(rows))
    return { updated: true, rows }
  } catch {
    return { updated: false, rows: null }
  }
}
