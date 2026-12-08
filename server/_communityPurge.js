// Guards for the admin-only purge of test rows. Kept pure so the rules are testable without Firestore: the endpoint
// reads the document, asks these functions, and only then writes the delete and the audit row together.
//
// Two kinds are in scope, and nothing else:
//   post    — a post that is already deleted (by staff or by its author). A live post is never purged here.
//   profile — an empty member shell: no name, no username, no points, no counters, no authored posts.
// Guest records and records with no provider are visitor records, not test rows, and are not reachable from here.

import { computeEarnedBadges } from '../src/utils/communityProfile.js'

const DELETED_POST_STATES = new Set(['deleted', 'deleted_by_user'])

export function purgePostBlockers(post = {}) {
  const blockers = []
  const status = String(post.status || '')
  if (!DELETED_POST_STATES.has(status) && post.deletedByUser !== true) blockers.push('المنشور مش محذوف. الحذف النهائي للسجلات المحذوفة فقط.')
  if (post.pinned === true) blockers.push('المنشور مثبّت. شيل التثبيت قبل الحذف.')
  if (Number(post.reportCount) > 0) blockers.push('على المنشور بلاغات مسجلة، راجعها الأول.')
  return blockers
}

export function purgeProfileBlockers(profile = {}, { authoredPosts = 0 } = {}) {
  const blockers = []
  if (String(profile.displayName || '').trim()) blockers.push('الملف فيه اسم عرض، مش مجرد هيكل فاضي.')
  if (String(profile.username || '').trim()) blockers.push('الملف فيه يوزرنيم.')
  if (Number(profile.points) > 0) blockers.push('الملف فيه نقاط.')
  if (Number(profile.postsCount) > 0 || Number(profile.commentsCount) > 0) blockers.push('عدّادات الملف مش صفر.')
  if (Number(authoredPosts) > 0) blockers.push('الملف له منشورات، امسحها الأول.')
  const avatar = String(profile.avatarId || '')
  if (avatar && avatar !== 'av_1') blockers.push('الملف فيه صورة مخصصة.')
  return blockers
}

// One plan object for both the dry run and the real delete, so the screen that shows what would go and the commit that
// removes it are computed from the same read and cannot disagree.
export function purgePlan({ kind = 'post', before = {}, authoredPosts = 0, counts = null } = {}) {
  const blockers = kind === 'profile' ? purgeProfileBlockers(before, { authoredPosts }) : purgePostBlockers(before)
  return {
    kind,
    blockers,
    before: {
      status: String(before.status || ''),
      deletedByUser: before.deletedByUser === true,
      pinned: before.pinned === true,
      reportCount: Number(before.reportCount) || 0,
      uid: String(before.uid || ''),
      displayName: String(before.displayName || ''),
      username: String(before.username || ''),
      points: Number(before.points) || 0
    },
    counts
  }
}

// A purged post leaves the collection, but the author's postsCount has only ever been incremented - on create in
// api/community.js, and by an explicit correction in server/_profileCounters.js - so a hard delete used to leave the
// counter, and the badge earned from it, claiming a post nobody can open. This is the withdrawal half of the award:
// the caller recounts the author's remaining posts from the collection (never from the stored counter, which is the
// thing that is wrong) and writes the corrected counter and badges in the same commit as the delete.
export function purgeAuthorCounterPatch({ profile = {}, remainingPosts = 0, remainingLikes } = {}) {
  const fields = {}, before = {}, after = {}
  const setCount = (field, next) => {
    const current = Math.max(0, Math.floor(Number(profile[field]) || 0))
    const value = Math.max(0, Math.floor(Number(next) || 0))
    if (value === current) return
    fields[field] = value
    before[field] = current
    after[field] = value
  }
  setCount('postsCount', remainingPosts)
  // remainingLikes is undefined when the caller is not correcting likes at all, and null when it asked for the recount and
  // could not read it. Only the second is an unverified value worth recording, and neither one writes a number: a
  // correction taken from the number it is correcting is not a correction.
  const likesUnverified = remainingLikes === null
  if (remainingLikes !== undefined && !likesUnverified) setCount('likesReceived', remainingLikes)
  const currentBadges = Array.isArray(profile.badges) ? profile.badges : []
  const nextBadges = computeEarnedBadges({ ...profile, ...fields })
  if (Object.keys(fields).length && JSON.stringify(nextBadges) !== JSON.stringify(currentBadges)) {
    fields.badges = nextBadges
    before.badges = currentBadges
    after.badges = nextBadges
  }
  if (!Object.keys(fields).length && !likesUnverified) return null
  return { fields, audit: { before, after, likesUnverified } }
}
