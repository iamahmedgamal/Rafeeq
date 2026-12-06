// Post-deploy link crawl: check every page the site advertises, on the host being checked.
//
// Seeds are the paths in sitemap.xml plus the root, because the root is a React shell and its
// links only exist after JavaScript runs. Discovered same-origin links are followed as well.
//
// functions/_middleware.js turns an unknown path into a real 404 carrying the 404.html body, so a
// page that is routed but missing from the uploaded build shows up as a non-200, or as the 404
// marker inside a 200.
const NOT_FOUND_MARKER = 'الصفحة مش موجودة'
const SKIP = [/^\/api\//, /^\/assets\//, /^\/\.well-known\//]

const hrefs = html => [...html.matchAll(/href="([^"#?]+)/g)].map(match => match[1])
const locs = xml => [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1])

async function seedPaths (origin) {
  try {
    const response = await fetch(new URL('/sitemap.xml', origin), { cache: 'no-store', signal: AbortSignal.timeout(15000) })
    if (!response.ok) return ['/']
    return ['/', ...locs(await response.text()).map(loc => new URL(loc).pathname)]
  } catch {
    return ['/']
  }
}

export async function crawlSite (base, { limit = 400, concurrency = 5, log = () => {} } = {}) {
  const origin = new URL(base)
  const seeds = await seedPaths(origin)
  const seen = new Set(seeds)
  const queue = [...seeds]
  const failures = []
  let checked = 0

  const worker = async () => {
    while (queue.length > 0 && checked < limit) {
      const path = queue.shift()
      checked += 1
      let response, body
      try {
        response = await fetch(new URL(path, origin), { cache: 'no-store', signal: AbortSignal.timeout(15000) })
        body = await response.text()
      } catch (error) {
        failures.push(`${path}: ${error.message}`)
        continue
      }
      if (!response.ok) {
        failures.push(`${path}: HTTP ${response.status}`)
        continue
      }
      if (!/text\/html/.test(response.headers.get('content-type') || '')) continue
      if (body.includes(NOT_FOUND_MARKER)) {
        failures.push(`${path}: served the 404 page with HTTP ${response.status}`)
        continue
      }
      for (const href of hrefs(body)) {
        const next = new URL(href, new URL(path, origin))
        if (next.origin !== origin.origin) continue
        const target = next.pathname
        if (seen.has(target) || SKIP.some(pattern => pattern.test(target))) continue
        seen.add(target)
        queue.push(target)
      }
    }
  }

  await Promise.all(Array.from({ length: concurrency }, worker))
  log(`crawled ${checked} page(s) from ${origin.origin} (${seeds.length} seeded)`)
  return { checked, failures }
}
