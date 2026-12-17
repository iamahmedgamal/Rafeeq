// The vault is the one part of the app whose only copy is on the phone, so the one moment it can be
// lost without a word is the moment something is about to erase the device. These three functions are
// the whole guard: whether to ask, what to say, and how to remember that the user already exported.
//
// Nothing here touches the vault or the screen. It takes a count and a timestamp and answers, so it
// can be tested in node and called from the delete flow and from the vault screen.
import { vt } from './vaultI18n.js'

// When the user last exported a vault backup. Absent means never, which is the case that matters.
export const VAULT_BACKUP_MARK_KEY = 'rfq_vault_backup_at'

// A backup older than this is worth mentioning again on the vault screen. Long enough not to nag.
export const BACKUP_STALE_DAYS = 30

const DAY_MS = 24 * 60 * 60 * 1000

const read = (storage, key) => {
  try { return storage?.getItem ? storage.getItem(key) : null } catch { return null }
}

export function lastVaultBackupAt(storage, key = VAULT_BACKUP_MARK_KEY) {
  const value = Number(read(storage, key))
  return Number.isFinite(value) && value > 0 ? value : 0
}

export function markVaultBackup(storage, now = Date.now(), key = VAULT_BACKUP_MARK_KEY) {
  try { storage?.setItem?.(key, String(now)); return true } catch { return false }
}

// Ask before erasing when there is something to lose and nothing recent to fall back on. A user with
// no documents is never stopped, and a user who exported this morning is not asked twice.
export function shouldWarnBeforeWipe({ documents = 0, lastBackupAt = 0, now = Date.now(), staleDays = BACKUP_STALE_DAYS } = {}) {
  const count = Number(documents) || 0
  if (count <= 0) return false
  const last = Number(lastBackupAt) || 0
  if (!last) return true
  return now - last > staleDays * DAY_MS
}

// Egyptian colloquial, and the count reads the way a person says it: واحد, مستندين, ٣-١٠ مستندات,
// eleven and up takes the singular again. Western digits throughout.
const documentsPhrase = (count) => {
  if (count === 1) return vt('مستند واحد')
  if (count === 2) return vt('مستندين')
  if (count >= 3 && count <= 10) return vt('{count} مستندات', { count })
  return vt('{count} مستند', { count })
}

// The one line to show before the vault is erased, or nothing when there is nothing to warn about.
export function wipeWarningLine(documents = 0) {
  const count = Number(documents) || 0
  if (count <= 0) return null
  return vt('عندك {documents} في الخزنة، والنسخة الوحيدة على التليفون. نزّل نسخة احتياطية الأول؟', { documents: documentsPhrase(count) })
}

// The quieter line for the vault screen, for a user who has documents and has not exported in a while.
export function staleBackupLine({ documents = 0, lastBackupAt = 0, now = Date.now(), staleDays = BACKUP_STALE_DAYS } = {}) {
  if (!shouldWarnBeforeWipe({ documents, lastBackupAt, now, staleDays })) return null
  return vt('آخر نسخة احتياطية من الخزنة قديمة. نزّل نسخة جديدة تحسباً لأي حاجة.')
}

