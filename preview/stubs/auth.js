// A signed-in, fully permitted admin, in memory. No sign-in flow and no network.
export const USER = { uid: 'synthetic-admin', email: 'synthetic@example.invalid', emailVerified: true, isAnonymous: false, displayName: 'مراجع تجريبي', getIdToken: async () => 'synthetic-token', getIdTokenResult: async () => ({ claims: {} }) }
export class GoogleAuthProvider { addScope() {} }
export const onAuthStateChanged = (_auth, cb) => { setTimeout(() => { try { cb(USER) } catch {} }, 0); return () => {} }
export const signInWithPopup = async () => ({ user: USER })
export const signOut = async () => {}
export const getAuth = () => ({ currentUser: USER })
