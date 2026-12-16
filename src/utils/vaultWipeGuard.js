// The one place that knows how many documents are actually in the vault, so the delete-account path
// does not have to reach into IndexedDB itself. The decision and the wording live in
// vaultBackupGuard.js, which is pure and tested; this file is only the adapter that reads the store.
//
// Why the caller asks with window.confirm and not with the app's own dialog: this check sits in front
// of the one action in the app that destroys documents, and a system dialog in a WebView cannot be
// styled, delayed, covered or dismissed by anything the app does later. A second styled modal would
// need new state in App.jsx, and a safety check that depends on plumbing nobody has read is how the
// original hole got there. The confirm text names both buttons for the same reason: "OK" and "Cancel"
// alone do not say which one erases the vault.
//
// What would replace it: the app's ConfirmModal, but only after the guard is proven in place, and
// only if the modal can carry two sentences and a danger style. That is a polish change. If it is
// ever swapped, keep the property that makes this safe: the check runs before wipeVault(), never
// after, and a "no" returns from deleteAccount without erasing anything.
import { vaultTransaction, VAULT_DOCUMENTS } from './vaultStorage.js'
import { VAULT_KEY_NAMES, getVaultScope, vaultKey } from './vaultScope.js'
import { lastVaultBackupAt, shouldWarnBeforeWipe, wipeWarningLine } from './vaultBackupGuard.js'
import { vt } from './vaultI18n.js'

// A count that cannot be read is treated as "nothing to lose" only because the caller must never be
// blocked from deleting an account by a storage error; the wipe itself would fail the same way.
export async function vaultDocumentCount(scope = getVaultScope()) {
  try {
    const count = await vaultTransaction(VAULT_DOCUMENTS, 'readonly', (store) => store.count(), scope)
    return Number(count) || 0
  } catch {
    return 0
  }
}

// What a destructive action should ask before it erases the vault: null when there is nothing to
// lose or a recent copy exists, otherwise the count and the sentence to put in front of the user.
export async function vaultWipeGuard(storage = globalThis.localStorage, scope = getVaultScope()) {
  const documents = await vaultDocumentCount(scope)
  if (!shouldWarnBeforeWipe({ documents, lastBackupAt: lastVaultBackupAt(storage, vaultKey(VAULT_KEY_NAMES.backupAt, scope)) })) return null
  const line = wipeWarningLine(documents)
  // The dialog has two buttons and neither of them says what it does, so the text says it for them.
  const confirmText = vt('{line} موافق: احذف من غير نسخة. إلغاء: ارجع ونزّل النسخة الأول.', { line })
  return { documents, line, confirmText }
}

