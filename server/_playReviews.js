// Written reviews, from the Android Publisher API. The Reporting API that carries the ratings average
// has no review text at all, so this is the only place the words come from.
//
// The row keeps only what the screen prints: stars, the text, when it was last touched, and the author
// name Google chose to show. Language and device metadata are dropped rather than carried around.
import { PACKAGE_ID } from '../src/admin/playAnalyticsData.js'
import { getGoogleAccessToken } from './_firebaseAdmin.js'

export const PLAY_REVIEWS_SCOPE = 'https://www.googleapis.com/auth/androidpublisher'
const ENDPOINT = 'https://androidpublisher.googleapis.com/androidpublisher/v3/applications/' + PACKAGE_ID + '/reviews'
const TIMEOUT_MS = 8000
const MAX_RESULTS = 50
const MAX_TEXT = 1200

// The Play service account is the same one releases use; named here so a missing key says which.
export const PLAY_REVIEWS_ENV = 'PLAY_SERVICE_ACCOUNT_JSON'
const eCode = code => Object.assign(new Error(code), { code })

function secondsToIso(value) {
  const seconds = Number(value?.seconds)
  if (!Number.isFinite(seconds) || seconds <= 0) return ''
  const ms = seconds * 1000
  return Number.isFinite(ms) ? new Date(ms).toISOString() : ''
}

// One review row per review. Google returns an array of comments; the first userComment is the review
// itself, and any developer reply rides along so the screen can show it was answered.
export function reviewsFromPayload(payload) {
  const reviews = Array.isArray(payload?.reviews) ? payload.reviews : []
  const rows = []
  for (const review of reviews) {
    const comments = Array.isArray(review?.comments) ? review.comments : []
    const user = comments.map(c => c?.userComment).find(c => c && typeof c === 'object')
    if (!user) continue
    // Google's own touch time is read once, by destructuring, and immediately becomes our `at`: it is an API
    // timestamp converted to a day the card prints, not a provenance date carried around as data.
    const { text: rawText, starRating, lastModified: touched } = user
    const text = String(rawText || '').slice(0, MAX_TEXT)
    const stars = Number(starRating)
    const at = secondsToIso(touched)
    const reply = comments.map(c => c?.developerComment).find(c => c && typeof c === 'object')
    const { text: replyText, lastModified: replyTouched } = reply || {}
    rows.push({
      id: String(review?.reviewId || '').slice(0, 120),
      author: String(review?.authorName || '').slice(0, 120),
      stars: Number.isFinite(stars) && stars >= 1 && stars <= 5 ? stars : null,
      text,
      at,
      reply: replyText ? String(replyText).slice(0, MAX_TEXT) : '',
      replyAt: reply ? secondsToIso(replyTouched) : '',
    })
  }
  return rows.sort((a, b) => String(b.at).localeCompare(String(a.at)))
}

export async function playReviews({ fetcher = globalThis.fetch, env = process.env, accessToken = getGoogleAccessToken, translationLanguage = 'ar' } = {}) {
  const raw = env[PLAY_REVIEWS_ENV]
  if (!raw) throw Object.assign(eCode('not_configured'), { envVar: PLAY_REVIEWS_ENV })
  let sa
  try {
    sa = JSON.parse(raw)
  } catch {
    throw Object.assign(eCode('not_configured'), { envVar: PLAY_REVIEWS_ENV })
  }
  const token = await accessToken(sa, [PLAY_REVIEWS_SCOPE])
  const url = `${ENDPOINT}?maxResults=${MAX_RESULTS}&translationLanguage=${encodeURIComponent(translationLanguage)}`
  const response = await fetcher(url, {
    method: 'GET',
    headers: { Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(TIMEOUT_MS),
    redirect: 'error',
  })
  if (response.status === 401 || response.status === 403) throw eCode('forbidden')
  if (!response.ok) throw eCode('play_unavailable')
  const rows = reviewsFromPayload(await response.json())
  return { ok: true, reviews: rows, count: rows.length, readAt: new Date().toISOString(), identity: 'play' }
}
