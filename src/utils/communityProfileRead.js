// One read of the signed-in user's own community profile, shared by the two places that need it.
//
// App.jsx asks for this document twice on the same auth event: once to fill the profile fields and once to decide
// whether the username prompt is due. Both are the same document for the same user, so the second read is pure cost
// on a free tier that is metered per read. This is a reader, not a cache of user content: it holds one snapshot for a
// short window and shares an in-flight request, so the two callers get the same answer from one read.
//
// A failed read is not remembered: the entry is dropped, so a later attempt asks again rather than caching the
// failure for the rest of the window.
export const COMMUNITY_PROFILE_TTL_MS = 30 * 1000

export function createCommunityProfileReader({ fetchDoc, now = () => Date.now(), ttlMs = COMMUNITY_PROFILE_TTL_MS } = {}) {
  if (typeof fetchDoc !== 'function') throw new Error('fetchDoc is required')
  const entries = new Map()

  function read(uid, { force = false } = {}) {
    if (typeof uid !== 'string' || !uid) return Promise.resolve(null)
    const t = now()
    const entry = entries.get(uid)
    if (!force && entry && t - entry.at < ttlMs) return entry.promise
    const promise = Promise.resolve()
      .then(() => fetchDoc(uid))
      .catch(error => { entries.delete(uid); throw error })
    entries.set(uid, { at: t, promise })
    return promise
  }

  function invalidate(uid) {
    if (uid) entries.delete(uid)
    else entries.clear()
  }

  return Object.assign(read, { invalidate, size: () => entries.size })
}

let shared = null
// The app's reader. The Firebase imports are lazy so this module can be tested without a browser or a project.
export function readCommunityProfile(uid, options) {
  if (!shared) {
    shared = createCommunityProfileReader({
      fetchDoc: async id => {
        const [{ doc, getDoc }, { db }] = await Promise.all([import('firebase/firestore'), import('../firebase')])
        return getDoc(doc(db, 'communityProfiles', id))
      }
    })
  }
  return shared(uid, options)
}

export function invalidateCommunityProfile(uid) {
  shared?.invalidate(uid)
}
