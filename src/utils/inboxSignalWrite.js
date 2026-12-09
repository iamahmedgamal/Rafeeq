// Telling every device that an announcement was published. It rides settings/app, the one document the
// shell already reads on each launch, so no device pays a read of its own to find out whether the
// messages collection changed. Best effort on purpose: a sender who lacks the settings permission still
// sends the message, and each device's copy ages out on its own instead.
//
// The firestore module is loaded lazily and can be injected, so this stays importable (and testable)
// without a browser or a network.
export const INBOX_SIGNAL_DOC = Object.freeze(['settings', 'app'])
export const inboxSignalPayload = stamp => ({ inboxAt: stamp })

let loaded = null
async function firestore() {
  if (!loaded) loaded = await import('firebase/firestore')
  return loaded
}

// Resolves true when the signal was written, false when it was not: it never rejects, so a send flow
// cannot fail because the signal did.
export async function markAnnouncementPublished(db, { set, reference, stamp, api } = {}) {
  try {
    const fs = set && reference ? null : (api || await firestore())
    const write = set || fs.setDoc
    const ref = reference || fs.doc
    const now = stamp || fs.serverTimestamp
    await write(ref(db, ...INBOX_SIGNAL_DOC), inboxSignalPayload(now()), { merge: true })
    return true
  } catch {
    return false
  }
}
