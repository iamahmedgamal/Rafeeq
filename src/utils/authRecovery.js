// What a refused Google sign-in means, kept apart from googleAuth.js so it can be checked in node
// without a Firebase SDK or a browser.
//
// The app signs in anonymously on first open, and linking that session to the Google account is how
// the records made before sign-in stay the same person's. Linking is an optimisation, not the
// requirement: every code below says the Google account already exists, is already attached, or is
// too old to prove it is the same session. In all of them the user asked to be signed in with that
// account, so signing in with the same credential is the outcome they asked for. Before this, three
// of the codes threw and the account could not be signed in at all on that device.
export const LINK_REFUSED_CODES = Object.freeze([
  'auth/credential-already-in-use',
  'auth/email-already-in-use',
  'auth/provider-already-linked',
  'auth/requires-recent-login',
  'auth/account-exists-with-different-credential',
])

export function shouldSignInAfterLinkError(code) {
  return LINK_REFUSED_CODES.includes(String(code || '').trim())
}

// A build made without @capacitor-firebase/authentication (or without the native sync that installs
// it) has no Google button at all on Android. The bundler's message is the only signal there is, and
// it has to reach the user as "update the app" instead of "try again", because trying again can
// never work.
const PLUGIN_MISSING = /plugin.*(not implemented|unavailable|implementation)|unable to resolve module|failed to fetch dynamically imported module/i

export function isNativeSignInUnavailable(error) {
  return PLUGIN_MISSING.test(`${error?.code || ''} ${error?.message || ''}`)
}
