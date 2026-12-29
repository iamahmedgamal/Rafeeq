// The community as a guest sees it (Ahmed, 29 Dec 2026: «نخلي الزائر يتفرج ونطلب منه تسجيل دخول لما يحب يسأل أو يرد»).
//
// Firestore's rules keep community reads for signed-in accounts, and opening them to everyone would bill every guest's
// scroll against the free 50,000 daily reads. This endpoint reads the newest active posts once with the service
// account and keeps the answer for five minutes in the isolate, and tells Cloudflare's edge to keep it too
// (s-maxage), so a thousand guests cost one query per window, not a thousand.
//
// It is read-only and carries the public face of a post only: no uid, no email, no moderation state, nothing a guest
// could not see on the post itself if they were signed in. Writing still goes through the signed-in actions.
import { fromFsDoc, getGoogleAccessToken } from './_firebaseAdmin.js'

export const PUBLIC_FEED_LIMIT = 30
export const PUBLIC_FEED_TTL_MS = 5 * 60 * 1000
const ROOMS = new Set(['services', 'transit'])

let memo = { at: 0, key: '', body: null }

/** The guest's view of one stored post. Pure, so it is tested. */
export function publicPost(id, d) {
  if (!d || d.status !== 'active') return null
  const body = String(d.body || '')
  return {
    id,
    room: ROOMS.has(d.room) ? d.room : 'services',
    tag: String(d.tag || 'question'),
    title: String(d.title || '').slice(0, 120),
    body: body.length > 400 ? body.slice(0, 400) + '…' : body,
    authorName: String(d.authorName || 'مستخدم رفيق').slice(0, 40),
    official: d.asOfficialRafeeq === true || d.official === true,
    commentsCount: Number(d.commentsCount) || 0,
    score: Number(d.score ?? d.votes ?? d.upvotes) || 0,
    createdAt: String(d.createdAt || ''),
  }
}

export async function publicFeed(req, res, sa, nowMs = Date.now()) {
  const room = ROOMS.has(req.query?.room) ? req.query.room : ''
  const key = room || 'all'
  res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=300')
  if (memo.body && memo.key === key && nowMs - memo.at < PUBLIC_FEED_TTL_MS) return res.status(200).json(memo.body)
  try {
    const token = await getGoogleAccessToken(sa, ['https://www.googleapis.com/auth/datastore'])
    const base = `https://firestore.googleapis.com/v1/projects/${sa.project_id}/databases/(default)/documents`
    // status + createdAt is an index the project already has (firestore.indexes.json); a room filter would need a
    // new composite index, so the room is picked from the answer instead.
    const r = await fetch(`${base}:runQuery`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ structuredQuery: {
        from: [{ collectionId: 'communityPosts' }],
        where: { fieldFilter: { field: { fieldPath: 'status' }, op: 'EQUAL', value: { stringValue: 'active' } } },
        orderBy: [{ field: { fieldPath: 'createdAt' }, direction: 'DESCENDING' }],
        limit: PUBLIC_FEED_LIMIT,
      } }),
    })
    if (!r.ok) {
      // A stale answer is better than none for a guest who is only looking.
      if (memo.body && memo.key === key) return res.status(200).json(memo.body)
      return res.status(503).json({ error: 'المجتمع مش متاح دلوقتي', code: 'feed_unavailable' })
    }
    const rows = await r.json()
    const posts = (Array.isArray(rows) ? rows : [])
      .map(row => row.document)
      .filter(Boolean)
      .map(doc => publicPost(doc.name.split('/').pop(), fromFsDoc(doc)))
      .filter(Boolean)
      .filter(p => !room || p.room === room)
    const body = { ok: true, posts, asOf: new Date(nowMs).toISOString() }
    memo = { at: nowMs, key, body }
    return res.status(200).json(body)
  } catch {
    if (memo.body && memo.key === key) return res.status(200).json(memo.body)
    return res.status(503).json({ error: 'المجتمع مش متاح دلوقتي', code: 'feed_unavailable' })
  }
}

export function resetPublicFeedMemo() { memo = { at: 0, key: '', body: null } }
