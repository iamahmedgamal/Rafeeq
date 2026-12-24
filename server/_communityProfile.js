// A community profile is a whole document: a name, points, badges, counters. The money paths used to write two fields
// of it (isPro and proAppearanceUntil) as a partial update, which CREATES the document when it is missing. api/community.js
// then found a profile that already existed and took its patch branch, so for anyone who paid with a receipt the name,
// the points and the badges were never written: they appeared in the community as an empty member (money path review,
// item 3, 24 December 2026). This module is the one place that knows what a new profile looks like, so the community
// screen and every money path cannot drift apart.
import { fromFsDoc, partialUpdateWrite, toFsDoc } from './_firebaseAdmin.js'

// The same defaults api/community.js has always used. Never derive the public name from the email address: it would
// leak the address publicly.
export function newCommunityProfile({ uid, isPro = false, proAppearanceUntil = '', now = new Date().toISOString() }) {
  return {
    uid,
    displayName: `عضو رفيق ${String(uid || '').slice(-4)}`,
    username: '',
    avatarId: 'av_1',
    gender: 'unspecified',
    nameColor: '',
    customTag: null,
    manualBadges: [],
    isPro: Boolean(isPro),
    proAppearanceUntil: isPro ? proAppearanceUntil : '',
    points: 0,
    badges: isPro ? ['pro_supporter'] : [],
    postsCount: 0,
    commentsCount: 0,
    bestAnswersCount: 0,
    likesReceived: 0,
    banned: false,
    mutedUntil: '',
    createdAt: now,
  }
}

// The write a money path should commit: a full document when there is no profile yet, and only the entitlement fields
// when there is one (the profile's own name, points and badges are the member's and are never overwritten here).
// `name` is the full resource name of the document, `base` the documents collection URL.
export async function proProfileWrite({ base, headers, name, uid, isPro, proAppearanceUntil = '', now, fetcher = globalThis.fetch }) {
  const response = await fetcher(`${base}/communityProfiles/${encodeURIComponent(uid)}`, { headers })
  if (!response.ok && response.status !== 404) throw new Error('community profile read failed')
  if (response.status === 404) {
    const profile = newCommunityProfile({ uid, isPro, proAppearanceUntil, now: now || new Date().toISOString() })
    return { currentDocument: { exists: false }, update: { name, fields: toFsDoc(profile) } }
  }
  const raw = await response.json()
  const fields = { isPro: Boolean(isPro), proAppearanceUntil: isPro ? proAppearanceUntil : '' }
  if (now) fields.updatedAt = now
  return partialUpdateWrite(name, fields, raw.updateTime ? { updateTime: raw.updateTime } : undefined)
}
