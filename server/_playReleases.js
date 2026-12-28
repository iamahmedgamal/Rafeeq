// Play release state, live, from the Android Publisher API.
//
// The Reporting API used by _playAnalytics.js has no release or review data at all, so this reads the
// same API the app store uses to publish: one edit, list the tracks, drop the edit. Nothing is written
// and no edit is committed, so a read can never change what is on the store.
//
// What it can and cannot answer: tracks and their version codes and release status are here. Google
// does not expose the review state of a submitted release through this API, so «هل بسه لسه بيراجع؟»
// still needs the console read kept beside it, with its own timestamp.
import { PACKAGE_ID } from '../src/admin/playAnalyticsData.js'
import { getGoogleAccessToken } from './_firebaseAdmin.js'

export const PLAY_RELEASES_SCOPE = 'https://www.googleapis.com/auth/androidpublisher'
const ENDPOINT = 'https://androidpublisher.googleapis.com/androidpublisher/v3/applications/' + PACKAGE_ID
const TIMEOUT_MS = 8000

const eCode = code => Object.assign(new Error(code), { code })

// Track names Google uses, in the words the console shows.
const TRACK_LABELS = { production: 'الإصدار العام', beta: 'بيتا المفتوحة', alpha: 'ألفا المغلقة', internal: 'الاختبار الداخلي' }
const STATUS_LABELS = { completed: 'منشور', inProgress: 'طرح تدريجي', halted: 'متوقف', draft: 'مسودة' }

// A release row the card can print: what version, on which track, in which state. Version codes are
// strings on purpose: 494 is a build number, not a quantity to add up.
export function releasesFromTracks(payload) {
  const tracks = Array.isArray(payload?.tracks) ? payload.tracks : []
  const rows = []
  for (const track of tracks) {
    const trackId = String(track?.track || '')
    if (!trackId || !Array.isArray(track?.releases)) continue
    for (const release of track.releases) {
      const codes = (Array.isArray(release?.versionCodes) ? release.versionCodes : []).map(String).filter(Boolean)
      if (!codes.length) continue
      const status = String(release?.status || '')
      rows.push({
        version: codes.join(', '),
        status: STATUS_LABELS[status] || status || '—',
        track: TRACK_LABELS[trackId] || trackId,
        statusCode: status,
        fraction: Number.isFinite(Number(release?.userFraction)) ? Number(release.userFraction) : null,
      })
    }
  }
  return rows.sort((a, b) => Number(b.version.split(',')[0]) - Number(a.version.split(',')[0]))
}

async function call(fetcher, url, options, token) {
  const response = await fetcher(url, {
    ...options,
    headers: { Authorization: `Bearer ${token}`, ...(options?.headers || {}) },
    signal: AbortSignal.timeout(TIMEOUT_MS),
    redirect: 'error',
  })
  return response
}

// Releases read the Play identity and nothing else.
//
// There used to be a fallback to the general Firebase service account, and it was worse than no fallback: that account
// cannot be granted Play Console access, so the call it made always came back 401/403 and the screen said "forbidden" -
// a permission problem that does not exist, hiding the real one, which is that no Play service account was configured.
// Main, 28 Dec 2026: a false "forbidden" is the same defect as a false zero. Missing configuration now says so, and
// names the variable that is missing.
export const PLAY_RELEASES_ENV = 'PLAY_SERVICE_ACCOUNT_JSON'

function playServiceAccount(env = process.env) {
  try {
    const raw = env.PLAY_SERVICE_ACCOUNT_JSON
    if (!raw) return null
    const sa = JSON.parse(raw)
    return sa && typeof sa.client_email === 'string' && typeof sa.private_key === 'string' ? sa : null
  } catch {
    return null
  }
}

export async function playReleases({ fetcher = globalThis.fetch, env = process.env, accessToken = getGoogleAccessToken } = {}) {
  const sa = playServiceAccount(env)
  if (!sa) throw Object.assign(eCode('not_configured'), { envVar: PLAY_RELEASES_ENV })
  const token = await accessToken(sa, [PLAY_RELEASES_SCOPE])
  const edit = await call(fetcher, `${ENDPOINT}/edits`, { method: 'POST' }, token)
  if (edit.status === 401 || edit.status === 403) throw eCode('forbidden')
  if (!edit.ok) throw eCode('play_unavailable')
  const id = String((await edit.json())?.id || '')
  if (!id) throw eCode('play_unavailable')
  try {
    const tracks = await call(fetcher, `${ENDPOINT}/edits/${encodeURIComponent(id)}/tracks`, { method: 'GET' }, token)
    if (tracks.status === 401 || tracks.status === 403) throw eCode('forbidden')
    if (!tracks.ok) throw eCode('play_unavailable')
    // `identity` names the credential that answered. It can only ever be 'play' now - the Firebase fallback is gone -
    // and it stays in the response so a reader never has to guess which account a number came from.
    return { ok: true, identity: 'play', releases: releasesFromTracks(await tracks.json()), reviewState: false, readAt: new Date().toISOString() }
  } finally {
    // The edit is dropped either way: an abandoned edit expires on its own, but leaving one behind for
    // every page view is not something to hand Google.
    try {
      await call(fetcher, `${ENDPOINT}/edits/${encodeURIComponent(id)}`, { method: 'DELETE' }, token)
    } catch {
      /* a read that already succeeded does not fail because cleanup did */
    }
  }
}
