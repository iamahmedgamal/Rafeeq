// Public page reader with SSRF guards. Two runtime paths:
// - Node (Vercel, local): DNS-pinned http/https request, unchanged behavior.
// - Cloudflare Workers (Pages Functions): DNS-over-HTTPS validation + fetch with
//   manual redirects. Workers cannot pin a connection to a resolved IP, so the
//   public-IP check happens before the fetch instead of during it.
// Same exports and semantics on both: fetchPublicPage(value, opts) -> {text, url}.

export const PUBLIC_PAGE_MAX_BYTES = 256 * 1024
const deniedV4 = [['0.0.0.0',8],['10.0.0.0',8],['100.64.0.0',10],['127.0.0.0',8],['169.254.0.0',16],['172.16.0.0',12],['192.0.0.0',24],['192.0.2.0',24],['192.88.99.0',24],['192.168.0.0',16],['198.18.0.0',15],['198.51.100.0',24],['203.0.113.0',24],['224.0.0.0',4],['240.0.0.0',4]]
const ipNumber = ip => ip.split('.').reduce((n, v) => (n * 256 + Number(v)) >>> 0, 0)

function isIPv4String(ip) {
  const parts = String(ip).split('.')
  return parts.length === 4 && parts.every(p => /^\d{1,3}$/.test(p) && Number(p) <= 255)
}

export function isPublicV4(ip) {
  return isIPv4String(ip) && !deniedV4.some(([base, bits]) => (ipNumber(ip) >>> (32 - bits)) === (ipNumber(base) >>> (32 - bits)))
}

function isWorkersRuntime() {
  return typeof navigator !== 'undefined' && navigator.userAgent === 'Cloudflare-Workers'
}

async function defaultResolver(hostname) {
  if (isWorkersRuntime()) {
    const ask = async type => {
      const r = await fetch(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(hostname)}&type=${type}`, { headers: { accept: 'application/dns-json' } })
      if (!r.ok) throw Error('DNS lookup failed')
      const j = await r.json()
      if (j.Status !== 0) throw Error('DNS lookup failed')
      return j.Answer || []
    }
    const [a, aaaa] = await Promise.all([ask('A'), ask('AAAA')])
    // fetch() may connect over IPv6, which this guard cannot validate: refuse hosts that publish AAAA records.
    if (aaaa.some(x => x.type === 28)) throw Error('Page host publishes IPv6')
    return a.filter(x => x.type === 1).map(x => x.data)
  }
  const { resolve4 } = await import('node:dns/promises')
  return resolve4(hostname)
}

export async function resolvePublicPage(value, resolver = defaultResolver) {
  const url = new URL(value)
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || (url.port && !['80', '443'].includes(url.port)) || url.hash || url.hostname.length > 253 || url.href.length > 2048) throw Error('Unsupported public page address')
  // IPv6 literals and IPv6-only hosts are not supported by this IPv4-pinned reader.
  if (url.hostname.includes(':') || url.hostname === 'localhost' || url.hostname.endsWith('.localhost') || url.hostname.endsWith('.local') || !url.hostname.includes('.')) throw Error('Unsupported page host')
  const addresses = isIPv4String(url.hostname) ? [url.hostname] : await resolver(url.hostname)
  if (!Array.isArray(addresses) || !addresses.length || addresses.some(ip => !isPublicV4(ip))) throw Error('Page host is not public IPv4')
  return { url, address: addresses[0] }
}

// Node-only pinned reader: connects to the validated address no matter what DNS says.
export function readPinnedPage({ url, address }, signal, requestFactory) {
  return new Promise((resolve, reject) => {
    const run = async () => {
      const http = await import('node:http')
      const https = await import('node:https')
      const transport = url.protocol === 'https:' ? https : http
      const req = (requestFactory || transport.request)(url, { method: 'GET', signal, agent: false, headers: { 'User-Agent': 'RafeeqDataExtractor/1.7', 'Accept': 'text/html,text/plain;q=0.9', 'Accept-Encoding': 'identity' }, lookup: (_host, options, callback) => callback(null, options.all ? [{ address, family: 4 }] : address, options.all ? undefined : 4) }, res => {
        if ([301, 302, 303, 307, 308].includes(res.statusCode)) { res.resume(); resolve({ status: res.statusCode, location: res.headers.location }); return }
        if (res.statusCode !== 200) { res.destroy(); reject(Error('Page unavailable')); return }
        if (!/^text\/(html|plain)(?:;|$)/i.test(res.headers['content-type'] || '') || (res.headers['content-encoding'] && !/^identity$/i.test(res.headers['content-encoding'])) || Number(res.headers['content-length']) > PUBLIC_PAGE_MAX_BYTES) { res.destroy(); reject(Error('Unsupported page response')); return }
        let bytes = 0; const chunks = []
        res.on('data', chunk => { bytes += chunk.length; if (bytes > PUBLIC_PAGE_MAX_BYTES) { reject(Error('Page too large')); res.destroy(); return } chunks.push(chunk) })
        res.on('error', reject); res.on('end', () => resolve({ status: 200, text: Buffer.concat(chunks).toString('utf8') }))
      })
      req.on('error', reject); req.end()
    }
    run().catch(reject)
  })
}

// Workers reader: same checks, no IP pinning (fetch always resolves the host itself).
async function readPageWorkers({ url }, signal) {
  const res = await fetch(url.href, { method: 'GET', redirect: 'manual', signal, headers: { 'User-Agent': 'RafeeqDataExtractor/1.7', 'Accept': 'text/html,text/plain;q=0.9' } })
  if ([301, 302, 303, 307, 308].includes(res.status)) return { status: res.status, location: res.headers.get('location') }
  if (res.status !== 200) throw Error('Page unavailable')
  if (!/^text\/(html|plain)(?:;|$)/i.test(res.headers.get('content-type') || '') || Number(res.headers.get('content-length')) > PUBLIC_PAGE_MAX_BYTES) throw Error('Unsupported page response')
  const reader = res.body.getReader()
  let bytes = 0; const chunks = []
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    bytes += value.length
    if (bytes > PUBLIC_PAGE_MAX_BYTES) { reader.cancel(); throw Error('Page too large') }
    chunks.push(value)
  }
  const merged = new Uint8Array(bytes)
  let offset = 0
  for (const chunk of chunks) { merged.set(chunk, offset); offset += chunk.length }
  return { status: 200, text: new TextDecoder().decode(merged) }
}

export async function fetchPublicPage(value, { resolver = defaultResolver, reader, timeoutMs = 6000 } = {}) {
  const controller = new AbortController(), timer = setTimeout(() => controller.abort(), timeoutMs)
  const aborted = new Promise((_, reject) => controller.signal.addEventListener('abort', () => reject(Error('Page read timed out')), { once: true }))
  const effectiveReader = reader || (isWorkersRuntime() ? readPageWorkers : readPinnedPage)
  try {
    let current = value
    for (let redirects = 0; redirects <= 2; redirects++) {
      const target = await Promise.race([resolvePublicPage(current, resolver), aborted])
      const page = await Promise.race([effectiveReader(target, controller.signal), aborted])
      if (page.status === 200) {
        if (typeof page.text !== 'string' || new TextEncoder().encode(page.text).length > PUBLIC_PAGE_MAX_BYTES) throw Error('Invalid page body')
        return { text: page.text, url: target.url.href }
      }
      if (![301, 302, 303, 307, 308].includes(page.status) || !page.location || redirects === 2) throw Error('Unsupported page redirect')
      const next = new URL(page.location, target.url)
      if (target.url.protocol === 'https:' && next.protocol !== 'https:') throw Error('Insecure page redirect')
      current = next.href
    }
  } finally { clearTimeout(timer) }
}
