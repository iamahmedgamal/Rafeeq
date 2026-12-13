// The published month document and the watcher's own state, both in Firestore, both written by our side only.
//
// settings/hijriMonths is the small file every phone reads: the rows both writers produce, with who wrote each
// one. settings/hijriWatch is the watcher's memory between runs — the newest article id it has seen, when it
// last looked, and which missed night it has already reported — and it is never published to phones.
//
// Every write is conditional on the revision that was read, so two writers landing at the same moment cannot
// silently lose one of them: the loser is told to read again rather than overwrite.
import { fromFsDoc, getGoogleAccessToken, getServiceAccount, partialUpdateWrite, firestoreHost } from './_firebaseAdmin.js'
import { hijriMonthsDocument, mergeMonthRows, revertMonthRow } from '../src/utils/hijriMonths.js'

export const MONTHS_DOC = 'hijriMonths'
export const WATCH_DOC = 'hijriWatch'

async function firestore() {
  const account = getServiceAccount()
  if (!account) return null
  const root = `projects/${account.project_id}/databases/(default)/documents`
  const token = await getGoogleAccessToken(account, ['https://www.googleapis.com/auth/datastore'])
  return { root, base: `${firestoreHost()}/v1/` + root, headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' } }
}

async function readDoc(fs, name) {
  const response = await fetch(`${fs.base}/settings/${name}`, { headers: fs.headers })
  if (response.status === 404) return { value: null, revision: null }
  if (!response.ok) throw Error(`read ${name} ${response.status}`)
  const document = await response.json()
  return { value: fromFsDoc(document), revision: document.updateTime || null }
}

async function writeDoc(fs, name, value, revision) {
  const write = partialUpdateWrite(`${fs.root}/settings/${name}`, value, revision ? { updateTime: revision } : { exists: false })
  const response = await fetch(`${fs.base}:commit`, { method: 'POST', headers: fs.headers, body: JSON.stringify({ writes: [write] }) })
  if (!response.ok) return { ok: false, revision: null }
  // The commit answers the updateTime it just wrote. Handing it back is what gives a first write a revision both
  // sides know, instead of leaving the document created and the screen still holding null.
  const body = await response.json().catch(() => null)
  return { ok: true, revision: body?.writeResults?.[0]?.updateTime || null }
}

// The published rows, newest document revision, and whether anything has ever been published.
export async function readMonthDocument() {
  const fs = await firestore()
  if (!fs) return { available: false, rows: [], updatedAt: '', revision: null }
  const { value, revision } = await readDoc(fs, MONTHS_DOC)
  return { available: true, rows: mergeMonthRows(value?.rows || []), updatedAt: value?.updatedAt || '', revision }
}

export async function readWatchState() {
  const fs = await firestore()
  if (!fs) return { available: false, state: {} }
  const { value } = await readDoc(fs, WATCH_DOC)
  return { available: true, state: value || {} }
}

export async function saveWatchState(state) {
  const fs = await firestore()
  if (!fs) return false
  const { revision } = await readDoc(fs, WATCH_DOC)
  const written = await writeDoc(fs, WATCH_DOC, state, revision)
  return written.ok
}

// One write of the whole row set, conditional on the revision the caller read. Returns { ok, conflict } so the
// caller can read again instead of overwriting someone else's month.
export async function saveMonthRows(rows, revision, { by = '', action = '' } = {}) {
  const fs = await firestore()
  if (!fs) return { ok: false, unavailable: true }
  const value = hijriMonthsDocument(rows)
  const written = await writeDoc(fs, MONTHS_DOC, value, revision)
  const ok = written.ok
  let auditFailed = false
  if (ok && by) {
    const audit = partialUpdateWrite(`${fs.root}/auditLog/${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, { action: action || 'save_hijri_months', detail: MONTHS_DOC, ts: value.updatedAt, by }, { exists: false })
    // The month is saved either way, but a save whose audit line did not land is a save with a missing record. The
    // caller is told, so it can answer a failure instead of reporting a clean write nobody can account for.
    const written = await fetch(`${fs.base}:commit`, { method: 'POST', headers: fs.headers, body: JSON.stringify({ writes: [audit] }) }).catch(() => null)
    auditFailed = !(written && written.ok)
  }
  return { ok, conflict: !ok, rows: value.rows, revision: written.revision || null, updatedAt: value.updatedAt, auditFailed }
}

// The row set with one month set by hand. The published statement it replaces rides along inside the row.
export function withManualRow(rows, row) {
  const kept = (Array.isArray(rows) ? rows : []).filter(existing => !(Number(existing.hy) === Number(row.hy) && Number(existing.hm) === Number(row.hm)))
  const current = mergeMonthRows(rows).find(existing => Number(existing.hy) === Number(row.hy) && Number(existing.hm) === Number(row.hm))
  const displaced = current && current.sourceKind === 'announced' ? current : current?.displaced || null
  return [...kept, displaced ? { ...row, displaced } : row]
}

// The row set with the watcher's row for a month. A month already set by hand keeps winning, and the
// announcement is stored inside it so the dashboard can still put the statement back later.
export function withAnnouncedRow(rows, row) {
  const list = Array.isArray(rows) ? rows : []
  const current = mergeMonthRows(list).find(existing => Number(existing.hy) === Number(row.hy) && Number(existing.hm) === Number(row.hm))
  if (current && current.sourceKind === 'manual') {
    // mergeMonthRows returns fresh objects, so the month is matched by identity of the month, not of the object.
    return list.map(existing => (Number(existing.hy) === Number(row.hy) && Number(existing.hm) === Number(row.hm) && existing.sourceKind === 'manual' ? { ...existing, displaced: row } : existing))
  }
  return [...list.filter(existing => !(Number(existing.hy) === Number(row.hy) && Number(existing.hm) === Number(row.hm))), row]
}

// The row set with the hand-set month dropped and the announcement, if there was one, put back.
export function withRevertedMonth(rows, hy, hm) {
  return revertMonthRow(rows, hy, hm)
}
