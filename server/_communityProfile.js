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
// A points award has the same shape of fault as the Pro write above: a partial update on a profile that does not exist
// yet fails the whole commit, so a member who earned points but never had a profile row lost the award and the action
// that carried it (money path review, item 7, 24 December 2026). The read decides between a whole new profile carrying
// the points and an increment on the existing one; a failed read still writes the increment, because a read failure is
// not a reason to drop the award, and a missing document then fails loudly instead of quietly.
export async function profilePointsIncrementWrite({ base, headers, name, uid, points, now, fetcher = globalThis.fetch }) {
  const amount = Number(points) || 0
  const at = now || new Date().toISOString()
  let response = null
  try { response = await fetcher(`${base}/communityProfiles/${encodeURIComponent(uid)}`, { headers }) } catch {}
  if (response && response.status === 404) {
    const profile = newCommunityProfile({ uid, now: at })
    profile.points = amount
    return { currentDocument: { exists: false }, update: { name, fields: toFsDoc(profile) } }
  }
  let raw = null
  if (response && response.ok) { try { raw = await response.json() } catch {} }
  const write = partialUpdateWrite(name, { uid, updatedAt: at }, raw?.updateTime ? { updateTime: raw.updateTime } : undefined)
  write.updateTransforms = [{ fieldPath: 'points', increment: { integerValue: String(amount) } }]
  return write
}

export async function proProfileWrite({ base, headers, name, uid, isPro, proAppearanceUntil = '', now, fetcher = globalThis.fetch }) {
  // A profile read that fails must not decide a money outcome. Before this read existed, one failed profile read in the
  // Play acknowledgement loop 500'd the whole cycle and skipped the remaining subscriptions (independent review of
  // 0d366de9, item 2). So a failed read falls back to the entitlement-only write, which is what every money path wrote
  // before, and says so in the log instead of throwing.
  const fallback = () => {
    console.error('[communityProfile] profile read failed; writing the entitlement only for', uid)
    return partialUpdateWrite(name, { isPro: Boolean(isPro), proAppearanceUntil: isPro ? proAppearanceUntil : '' })
  }
  let response
  try { response = await fetcher(`${base}/communityProfiles/${encodeURIComponent(uid)}`, { headers }) } catch { return fallback() }
  if (!response || (!response.ok && response.status !== 404)) return fallback()
  if (response.status === 404) {
    const profile = newCommunityProfile({ uid, isPro, proAppearanceUntil, now: now || new Date().toISOString() })
    return { currentDocument: { exists: false }, update: { name, fields: toFsDoc(profile) } }
  }
  let raw
  try { raw = await response.json() } catch { return fallback() }
  const fields = { isPro: Boolean(isPro), proAppearanceUntil: isPro ? proAppearanceUntil : '' }
  if (now) fields.updatedAt = now
  return partialUpdateWrite(name, fields, raw.updateTime ? { updateTime: raw.updateTime } : undefined)
}
