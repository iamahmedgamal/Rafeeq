// The dashboard's release card used to call api.github.com straight from the browser. An unauthenticated GitHub
// budget is 60 requests an hour per IP, and every dashboard load spends two, so a night of pushes left the card
// reading "not available" (25 Dec 2026, Ahmed). The list is read here instead: our function, with a token when the
// server has one, and an answer the edge may keep for ten minutes.
//
// Two layers, because either alone has a hole: an in-memory copy answers repeat calls inside one instance, and the
// s-maxage header lets the CDN answer every other instance and every reload without invoking the function at all.
// When GitHub refuses and a copy exists, the copy is served with stale:true rather than an error - a card showing a
// ten-minute-old list is better than a card saying the data is not available.
const API = 'https://api.github.com/repos/iamahmedgamal/Rafeeq-eg/releases?per_page=100'
const TTL_MS = 10 * 60 * 1000
// `draft` is deliberately not carried: a draft release is not published, and this endpoint answers a public, cached
// request - serving one would put notes, asset names and download links nobody has released in front of anyone who
// asks (W07, 26 Dec 2026). The filter below drops them before they reach the list, so there is no field to read.
const KEEP = ['tag_name', 'name', 'prerelease', 'published_at', 'created_at', 'html_url', 'assets', 'body']

// The list, trimmed to the fields the dashboard reads. A release carries an APK's download_url, size and digest, and
// the card sums download_count over them; nothing else is needed on the screen.
export function trimReleases(list) {
  if (!Array.isArray(list)) return []
  return list.filter(row => row && typeof row === 'object' && row.draft !== true).map(row => {
    const out = {}
    for (const key of KEEP) if (row[key] !== undefined) out[key] = row[key]
    if (Array.isArray(row.assets)) out.assets = row.assets.map(a => ({ name: a?.name, size: a?.size, state: a?.state, digest: a?.digest, download_count: a?.download_count, browser_download_url: a?.browser_download_url }))
    return out
  })
}

export function createGithubReleases({ fetcher = globalThis.fetch, now = () => Date.now(), token = () => process.env.GITHUB_TOKEN, ttlMs = TTL_MS } = {}) {
  let cached = null // {at, releases} - one instance answers several requests, so the copy lives per instance
  return async function read() {
    const at = now()
    if (cached && at - cached.at < ttlMs) return { releases: cached.releases, cached: true, stale: false }
    const headers = { Accept: 'application/vnd.github+json', 'User-Agent': 'rafeeq-dashboard' }
    const t = token()
    if (t) headers.Authorization = `Bearer ${t}`
    // One retry before the answer becomes a refusal: the first call after a deploy met a transient upstream failure
    // and the card showed "not available" for a minute (25 Dec 2026). A second attempt costs nothing when the first
    // one worked, and it turns a blip into a slow answer instead of an empty card.
    const attempt = async () => {
      try {
        return await fetcher(API, { headers })
      } catch {
        return null
      }
    }
    let response = await attempt()
    if (!response || !response.ok) response = await attempt()
    if (!response || !response.ok) {
      // A refusal with a copy in hand is a stale answer, not a failure: the card still names a release.
      if (cached) return { releases: cached.releases, cached: true, stale: true, upstream: response ? response.status : 0 }
      return { releases: null, cached: false, stale: false, upstream: response ? response.status : 0 }
    }
    const list = await response.json().catch(() => null)
    if (!Array.isArray(list)) {
      if (cached) return { releases: cached.releases, cached: true, stale: true, upstream: response.status }
      return { releases: null, cached: false, stale: false, upstream: response.status }
    }
    const releases = trimReleases(list)
    cached = { at, releases }
    return { releases, cached: false, stale: false }
  }
}

// The route. A read the dashboard makes on every visit must never answer 500 to a person: the three answers are
// "here is the list", "here is the copy I have", and "I could not read it, and here is why".
export function handleGithubReleases(read) {
  return async function handler(req, res) {
    const target = res
    const result = await read()
    if (!result.releases) {
      // Only the status is reported, never a body: GitHub's refusals can carry a rate-limit page.
      target.setHeader('Cache-Control', 'no-store')
      return target.status(503).json({
        error: 'تعذر قراءة قائمة إصدارات GitHub.',
        code: 'github_releases_unavailable',
        upstream: result.upstream || 0
      })
    }
    // Ten minutes at the edge: the reason this endpoint exists. A stale copy is kept only five.
    target.setHeader('Cache-Control', result.stale ? 'public, s-maxage=300' : 'public, s-maxage=600, stale-while-revalidate=3600')
    return target.status(200).json({ releases: result.releases, cached: result.cached, stale: result.stale })
  }
}
