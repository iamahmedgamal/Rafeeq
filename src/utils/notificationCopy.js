// The panel owns the copy in settings/notificationTemplates, and the code string is the floor: a document that does not
// exist, a read that fails, or a row that is missing ends at the copy in the repo. The sender paths read it on the
// server; this is the client read for the reminders that fire from the device, so a reviewer's edit reaches them without
// a build. The pure helpers live in notificationTemplates.js so they can be tested without a database.
import { db } from '../firebase'
import { doc, getDocFromServer } from 'firebase/firestore'
import { copyOverridesFromDoc } from './notificationTemplates.js'

export const NOTIFICATION_COPY_DOC = 'notificationTemplates'

let pending = null
let cached = null

/** One read per session, shared by every caller; a failure is cached as empty so a dead network is not retried in a loop. */
export async function loadNotificationCopyOverrides() {
  if (cached) return cached
  if (pending) return pending
  pending = (async () => {
    try {
      const snapshot = await getDocFromServer(doc(db, 'settings', NOTIFICATION_COPY_DOC))
      cached = snapshot && snapshot.exists() ? copyOverridesFromDoc(snapshot.data()) : {}
    } catch {
      cached = {}
    }
    return cached
  })()
  return pending
}

export function __resetNotificationCopyForTests() { pending = null; cached = null }
