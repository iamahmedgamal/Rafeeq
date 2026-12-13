// The community routes card has three different things to say, and it used to print one sentence for all of them:
// the collection is empty, the read failed, or the read has not come back yet. A rider cannot act on a sentence that
// cannot tell them which one it is, and "we could not read them" must never be written as "there are none".
export const COMMUNITY_READ = Object.freeze({
  LOADING: 'loading',
  LIST: 'list',
  EMPTY: 'empty',
  OFFLINE: 'offline',
  UNREADABLE: 'unreadable'
})

// Firestore reports an unreachable backend as 'unavailable'. That is the only code this card may blame on the
// connection: permission-denied, failed-precondition and anything else are our problem, not the reader's network.
const CONNECTION_CODES = new Set(['unavailable'])

export function communityReadView({ state = 'loading', errorCode = '', online = true, routeCount = 0 } = {}) {
  if (state === 'error') {
    return online === false || CONNECTION_CODES.has(String(errorCode)) ? COMMUNITY_READ.OFFLINE : COMMUNITY_READ.UNREADABLE
  }
  if (state === 'ready') return routeCount > 0 ? COMMUNITY_READ.LIST : COMMUNITY_READ.EMPTY
  return COMMUNITY_READ.LOADING
}
