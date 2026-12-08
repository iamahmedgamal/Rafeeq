// «إلغاء تسجيل الدخول والمتابعة كزائر» is a promise, and until now the app broke it: the button only
// closed the username step and left the Google session running, so the person was signed in while the
// app told them they were a guest. This is the whole of that promise in one place, so a test can hold
// it: sign the account out, put the app back in the anonymous session everyone else uses, and take
// away the skip flag the old behaviour left behind (it silenced the username step for that account
// for good, so signing in again later would never ask for a name).
//
// Nothing here touches the person's data: tickets and points live server-side under their uid, and
// signing out neither deletes nor rewrites any of it. One limit worth knowing: the guest session
// started here is a fresh anonymous uid, because Firebase cannot re-enter the anonymous account that
// was linked to Google. Anything filed under that account stays with it, and comes back the next time
// the person signs in with it.

export const skipUnameKey = uid => `rfq_skip_uname_${uid}`

/**
 * @param {object} o
 * @param {string} o.uid            the account that was just signed in (its skip flag is removed)
 * @param {() => Promise<void>} o.signOut   the app's own sign-out (native also releases the push token)
 * @param {() => Promise<object>} o.ensureAuth  starts the anonymous session when there is none
 * @param {Storage} o.storage       window.localStorage, injected so this can be tested
 * @returns {Promise<{signedOut:boolean,guest:boolean,clearedSkip:boolean}>}
 */
export async function returnToGuest({ uid, signOut, ensureAuth, storage }) {
  const result = { signedOut: false, guest: false, clearedSkip: false }
  if (uid) {
    try { storage.removeItem(skipUnameKey(uid)); result.clearedSkip = true } catch {}
  }
  try { await signOut() } catch { return result }
  result.signedOut = true
  // The guest state is a session, not the absence of one: the app signs tickets and points against an
  // anonymous uid, so the anonymous session is started again instead of leaving the app signed out.
  try { const u = await ensureAuth(); result.guest = !!(u && u.isAnonymous) } catch {}
  return result
}
