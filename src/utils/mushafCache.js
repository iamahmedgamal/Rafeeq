export const MUSHAF_CACHE_NAME = 'rafeeq-mushaf-v12_1'
// Pinned to an exact commit of the open-license MushafDatabase repo (folder "SVG V1.01").
// Served from our own fork (iamahmedgamal) so upstream deletion can never break downloads;
// same commit hash, served free via jsDelivr with the raw GitHub URL as fallback.
export const MUSHAF_CDN_REF = 'ae5786ab08597f8123575dec4e774f1eca195e0f'
export const MUSHAF_FOLDER = 'SVG%20V1.01'
export const MUSHAF_CDN_BASE = `https://cdn.jsdelivr.net/gh/iamahmedgamal/MushafDatabase-Ligature-Based-SVG@${MUSHAF_CDN_REF}/${MUSHAF_FOLDER}`
// Fallback if jsDelivr is blocked or refuses a large repo
export const MUSHAF_RAW_BASE = `https://raw.githubusercontent.com/iamahmedgamal/MushafDatabase-Ligature-Based-SVG/${MUSHAF_CDN_REF}/${MUSHAF_FOLDER}`
export const MIN_SVG_BYTES = 400

// The page's shape, and the shape of the frame around it once cropMushafSvg has padded it. The reader sizes its
// frame from this instead of filling the screen height, so the page is never letterboxed inside a taller card.
export const MUSHAF_PAGE_SIZE = { w: 382.68, h: 547.09 }
export const MUSHAF_FRAME_ASPECT = (MUSHAF_PAGE_SIZE.w * (1 + 0.018 * 2)) / (MUSHAF_PAGE_SIZE.h * (1 + 0.015 * 2))

// Official Madinah Mushaf 604-page Juz starting pages
export const JUZ_START_PAGES = [
  1, 22, 42, 62, 82, 102, 121, 142, 162, 182,
  201, 222, 242, 262, 282, 302, 322, 342, 362, 382,
  402, 422, 442, 462, 482, 502, 522, 542, 562, 582
]

export const pad3 = n => String(n).padStart(3, '0')
export const mushafSvgUrl = p => `${MUSHAF_CDN_BASE}/${pad3(p)}.svg`
export const mushafSvgFallbackUrl = p => `${MUSHAF_RAW_BASE}/${pad3(p)}.svg`
export const mushafPngUrl = p => `https://cdn.islamic.network/quran/images/high-resolution/page${pad3(p)}.png`
export const mushafCacheKeyUrl = p => `${MUSHAF_CDN_BASE}/${pad3(p)}.svg?v=170`

// First page of each surah in the Madinah Mushaf (index 0 = surah 1)
export const SURAH_START_PAGES = [
  1, 2, 50, 77, 106, 128, 151, 177, 187, 208, 221, 235, 249, 255, 262, 267, 282, 293, 305, 312,
  322, 332, 342, 350, 359, 367, 377, 385, 396, 404, 411, 415, 418, 428, 434, 440, 446, 453, 458, 467,
  477, 483, 489, 496, 499, 502, 507, 511, 515, 518, 520, 523, 526, 528, 531, 534, 537, 542, 545, 549,
  551, 553, 554, 556, 558, 560, 562, 564, 566, 568, 570, 572, 574, 575, 577, 578, 580, 582, 583, 585,
  586, 587, 587, 589, 590, 591, 591, 592, 593, 594, 595, 595, 596, 596, 597, 597, 598, 598, 599, 599,
  600, 600, 601, 601, 601, 602, 602, 602, 603, 603, 603, 604, 604, 604
]
export const surahForPage = p => {
  let n = 1
  for (let i = 0; i < SURAH_START_PAGES.length; i++) if (SURAH_START_PAGES[i] <= p) n = i + 1
  return n
}
export const juzForPage = p => {
  let j = 1
  for (let i = 0; i < JUZ_START_PAGES.length; i++) if (JUZ_START_PAGES[i] <= p) j = i + 1
  return j
}
// The SVG words carry data-surah; the first one is the surah at the top of the page.
export const firstSurahInSvg = text => {
  const m = /data-surah="(\d+)"/.exec(text || '')
  const n = m ? Number(m[1]) : 0
  return n >= 1 && n <= 114 ? n : 0
}

// Where the calligraphy of a page actually sits, in viewBox units.
//
// Every path in this dataset is one "M x,y" followed by relative cubic segments and a close, so the box is the
// union of the move points and the curve control points. A cubic never leaves the hull of its control points, so
// this box is never smaller than the drawn page: a page moved until this box is centred can never lose a letter.
// Anything it does not understand (an arc, a transform) returns null, and the page is then left exactly as it was.
export function mushafInkBox(svgText) {
  if (typeof svgText !== 'string') return null
  const tags = svgText.match(/<path\b[^>]*\sd="[^"]*"/g)
  if (!tags || !tags.length) return null
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
  const point = (x, y) => {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return false
    if (x < minX) minX = x
    if (x > maxX) maxX = x
    if (y < minY) minY = y
    if (y > maxY) maxY = y
    return true
  }
  for (const tag of tags) {
    const d = /\sd="([^"]*)"/.exec(tag)[1]
    const tokens = d.match(/[A-Za-z]|-?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g)
    if (!tokens) continue
    let i = 0, cx = 0, cy = 0, cmd = ''
    while (i < tokens.length) {
      const token = tokens[i]
      if (/^[A-Za-z]$/.test(token)) { cmd = token; i++; continue }
      if (cmd === 'M' || cmd === 'L') {
        const x = Number(tokens[i]), y = Number(tokens[i + 1])
        if (!point(x, y)) return null
        cx = x; cy = y; i += 2
        cmd = 'L'
      } else if (cmd === 'm' || cmd === 'l') {
        const x = cx + Number(tokens[i]), y = cy + Number(tokens[i + 1])
        if (!point(x, y)) return null
        cx = x; cy = y; i += 2
        cmd = 'l'
      } else if (cmd === 'c' || cmd === 'C') {
        const rel = cmd === 'c'
        const bx = rel ? cx : 0, by = rel ? cy : 0
        const x1 = bx + Number(tokens[i]), y1 = by + Number(tokens[i + 1])
        const x2 = bx + Number(tokens[i + 2]), y2 = by + Number(tokens[i + 3])
        const x3 = bx + Number(tokens[i + 4]), y3 = by + Number(tokens[i + 5])
        if (!point(x1, y1) || !point(x2, y2) || !point(x3, y3)) return null
        cx = x3; cy = y3; i += 6
      } else if (cmd === 'z' || cmd === 'Z') {
        cmd = ''
        i++
      } else {
        return null
      }
    }
  }
  if (!(maxX >= minX) || !(maxY >= minY)) return null
  return { x: minX, y: minY, w: maxX - minX, h: maxY - minY }
}

// The marker a page carries once its viewBox has been set, so a page read back from the cache is never framed
// twice and the frame never creeps.
// The Quran lines of a page. A page file holds three things besides the text: the surah name, the juz name
// («الجزء الأول» and friends) and the page number, each in its own named group. The lines decide where the page's
// text sits, and the three names come back inside the frame at the size the page prints them: Ahmed wants the
// printed frame back («ده اللي بيخلي الصفحة تبان مصحف مش صورة»), small and quiet in the margin, not redrawn.
export const MUSHAF_TEXT_GROUP = 'md-page-inner'

// The three printed names, in the order a page carries them: the surah across the top, the juz beside it, and the
// page number at the foot.
export const MUSHAF_ORNAMENT_GROUPS = [
  'md-non-quranic-header-surah-name',
  'md-non-quranic-header-juz-name',
  'md-non-quranic-page-number'
]

export function mushafTextColumnBox(svgText) {
  if (typeof svgText !== 'string') return null
  const at = svgText.indexOf(`id="${MUSHAF_TEXT_GROUP}"`)
  if (at < 0) return null
  // The line groups are the last thing in the file, so the rest of the document is exactly the Quran text.
  return mushafInkBox(svgText.slice(at))
}

// The drawn box of one named group, found by walking its own <g> to the matching close. A group that is not on this
// page (the opening pages carry their headers inside the text block) has no box, which is not an error.
export function mushafGroupBox(svgText, id) {
  if (typeof svgText !== 'string' || !id) return null
  const at = svgText.indexOf(`id="${id}"`)
  if (at < 0) return null
  const start = svgText.lastIndexOf('<g', at)
  if (start < 0) return null
  let i = start, depth = 0
  while (i < svgText.length) {
    const open = svgText.indexOf('<g', i)
    const close = svgText.indexOf('</g>', i)
    if (close < 0) return null
    if (open >= 0 && open < close) { depth++; i = open + 2 } else {
      depth--; i = close + 4
      if (depth === 0) return mushafInkBox(svgText.slice(start, i))
    }
  }
  return null
}

// The box the printed names occupy, or null when a page carries none of them.
export function mushafOrnamentBox(svgText) {
  let box = null
  for (const id of MUSHAF_ORNAMENT_GROUPS) {
    const part = mushafGroupBox(svgText, id)
    if (!part) continue
    if (!box) { box = { ...part }; continue }
    const x2 = Math.max(box.x + box.w, part.x + part.w)
    const y2 = Math.max(box.y + box.h, part.y + part.h)
    box = { x: Math.min(box.x, part.x), y: Math.min(box.y, part.y), w: x2 - Math.min(box.x, part.x), h: y2 - Math.min(box.y, part.y) }
  }
  return box
}

// Two boxes as one, or whichever exists.
export function mushafUnionBox(a, b) {
  if (!a) return b ? { ...b } : null
  if (!b) return { ...a }
  const x2 = Math.max(a.x + a.w, b.x + b.w)
  const y2 = Math.max(a.y + a.h, b.y + b.h)
  return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: x2 - Math.min(a.x, b.x), h: y2 - Math.min(a.y, b.y) }
}

export const MUSHAF_FRAME_MARK = 'data-mushaf-frame'

// Frames the page: a hair of padding so nothing touches the edge, and the page moved until its own calligraphy is
// centred. The source pages are halves of a printed spread, so their text block sits about 23 units off centre, to
// the left on an odd page and to the right on an even one; a phone shows one page at a time, and a page that sits
// left of centre inside its own frame is exactly what «جايه على الشمال شويه» was. The frame keeps the page's size,
// so every page renders at the same scale.
export function cropMushafSvg(svgText) {
  if (typeof svgText !== 'string' || !svgText.includes('viewBox')) return svgText
  if (svgText.includes(MUSHAF_FRAME_MARK)) return svgText
  const framed = svgText.replace(/viewBox="([\d.\-]+)[\s,]+([\d.\-]+)[\s,]+([\d.\-]+)[\s,]+([\d.\-]+)"/, (_, x, y, w, h) => {
    const nx = Number(x), ny = Number(y), nw = Number(w), nh = Number(h)
    if (!Number.isFinite(nw) || !Number.isFinite(nh) || nw <= 0 || nh <= 0) return _
    // The frame is the Quran column plus the three names the page prints around it: the surah and juz across the
    // top margin and the page number at the foot. The page's own wide margins still leave the screen, which is what
    // put the text edge to edge on a phone, but the printed frame comes back so the screen reads as a mushaf page.
    const column = mushafTextColumnBox(svgText)
    const ink = column
      ? mushafUnionBox(column, mushafOrnamentBox(svgText))
      : mushafInkBox(svgText)
    // A box with no width or height is one stray path, not a page: that page keeps the plain symmetric padding.
    if (ink && ink.w > nw * 0.1 && ink.h > nh * 0.1) {
      const padX = ink.w * 0.004
      const padY = ink.h * 0.004
      return `viewBox="${(ink.x - padX).toFixed(1)} ${(ink.y - padY).toFixed(1)} ${(ink.w + padX * 2).toFixed(1)} ${(ink.h + padY * 2).toFixed(1)}"`
    }
    const padX = nw * 0.018
    const padY = nh * 0.015
    return `viewBox="${(nx - padX).toFixed(1)} ${(ny - padY).toFixed(1)} ${(nw + padX * 2).toFixed(1)} ${(nh + padY * 2).toFixed(1)}"`
  })
  if (framed === svgText) return svgText
  return framed.replace(/<svg\b/, `<svg ${MUSHAF_FRAME_MARK}="1"`)
}

export const MUSHAF_SVG_TYPE = 'image/svg+xml'
export const MUSHAF_GZIP_TYPE = 'application/gzip'

const hasCompressionStream = () => typeof CompressionStream === 'function'
const hasDecompressionStream = () => typeof DecompressionStream === 'function'
// 'gzip' means pages are stored as compressed members and inflated per page on read.
export const mushafStoreFormat = () => (hasCompressionStream() && hasDecompressionStream() ? 'gzip' : 'svg')

async function gzipSvgBlob(blob) {
  if (!hasCompressionStream() || !blob) return null
  try {
    const packed = await new Response(blob.stream().pipeThrough(new CompressionStream('gzip'))).blob()
    return packed && packed.size > 0 ? packed : null
  } catch {
    return null
  }
}

async function gunzipToText(blob) {
  const stream = blob.stream().pipeThrough(new DecompressionStream('gzip'))
  return new Response(stream).text()
}

export function isValidMushafSvg(text) {
  if (typeof text !== 'string') return false
  const trimmed = text.trim()
  return trimmed.length >= MIN_SVG_BYTES && trimmed.includes('<svg') && trimmed.includes('</svg>')
}

// ─── Page images from files.quran.app ───────────────────────────────────────────────────────────────
// The pages Ahmed pointed at are the ones the reference app reads: the Madinah mushaf images published at
// files.quran.app. They are not served one page at a time. Each script and screen width ships as one zip
// (width 1280 is 79.6 MB, width 1920 is 124.9 MB) whose entries are width_<w>/pageNNN.png.
//
// Downloading 80 MB to open page 3 is not a download, it is a wait. The archive carries a central directory
// (56.9 KB for 619 entries) at a known offset, so the reader reads that once, then asks for the one member it
// needs as a byte range and inflates it. Same bytes the app shows, about 125 KB per page, and the page cache
// keeps working exactly as before: one blob per page, one key per page.
export const QFA_ZIP_BASE = 'https://files.quran.app/hafs/madani/zips'
const QFA_INDEX_TTL_MS = 6 * 60 * 60 * 1000
const qfaIndexCache = new Map()

// The width the archive offers that matches this screen. 1920 on a large high-density display, 1280 everywhere
// else: both exist at the source, and the smaller one is the same page at half the bytes.
export function qfaWidth() {
  try {
    const screen = typeof window !== 'undefined' ? window.screen : null
    const dpr = Number((typeof window !== 'undefined' && window.devicePixelRatio) || 1)
    const long = Math.max(Number(screen?.width) || 0, Number(screen?.height) || 0) * dpr
    return long >= 1500 ? 1920 : 1280
  } catch {
    return 1280
  }
}
// The base can be pointed elsewhere from the page, which is how a local proof serves a same-origin mirror of the
// archive. On the device nothing sets it and the address below is the one used.
const qfaBase = () => (typeof window !== 'undefined' && window.__RFQ_QFA_BASE) || QFA_ZIP_BASE
export const qfaZipUrl = (w = qfaWidth()) => `${qfaBase()}/images_${w}.zip`
export const qfaEntryName = (page, w = qfaWidth()) => `width_${w}/page${pad3(page)}.png`
export const qfaCacheKeyUrl = (page, w = qfaWidth()) => `${qfaZipUrl(w)}!/${qfaEntryName(page, w)}`
// The same host also serves every page as its own PNG, and an <img> needs no permission to show it. The archive
// needs a byte range, and a browser cannot ask for one: files.quran.app sends no CORS header, so the request is
// refused before it leaves. This address is what a browser reads, and the service worker keeps it for offline.
export const QFA_PAGE_BASE = 'https://files.quran.app/hafs/madani'
export const qfaPngUrl = (page, w = qfaWidth()) => `${QFA_PAGE_BASE}/width_${w}/page${pad3(page)}.png`
export const isQfaPngUrl = url => /^https:\/\/files\.quran\.app\/hafs\/madani\/width_\d+\/page\d{3}\.png$/i.test(String(url || ''))
export const isQfaCacheKey = url => /\/images_\d+\.zip!\/width_\d+\/page\d{3}\.png$/i.test(String(url || ''))

const qfaU16 = (b, at) => b[at] | (b[at + 1] << 8)
const qfaU32 = (b, at) => (b[at] | (b[at + 1] << 8) | (b[at + 2] << 16) | (b[at + 3] << 24)) >>> 0

// One byte range, with the offsets the server actually answered. A host that ignores Range answers 200 with the
// whole archive, and that is treated as a failure: reading 80 MB to get 125 KB is the thing this avoids.
// The archive host sends no CORS header, so on the device the range is read by the native PageRange plugin. In a
// browser, and in the tests, the same range goes over fetch. Both answer the same shape.
const nativeRange = () => {
  try {
    return typeof window !== 'undefined' ? window.Capacitor?.Plugins?.PageRange : null
  } catch {
    return null
  }
}

const base64ToBytes = text => {
  const binary = atob(text)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return bytes
}

async function qfaRange(url, from, to, signal) {
  const plugin = nativeRange()
  if (plugin && typeof plugin.getRange === 'function' && /^https:\/\/files\.quran\.app\//.test(url)) {
    const answer = from === null
      ? await plugin.getRange({ url, suffix: to })
      : await plugin.getRange({ url, start: from, end: to })
    const m = /bytes\s+(\d+)-(\d+)\/(\d+)/i.exec(String(answer?.contentRange || ''))
    if (!m || !answer?.base64) throw new Error('qfa-range-header')
    return { bytes: base64ToBytes(answer.base64), start: Number(m[1]) }
  }
  const res = await fetch(url, { signal, headers: { Range: from === null ? `bytes=-${to}` : `bytes=${from}-${to}` } })
  if (res.status !== 206) throw new Error('qfa-range-' + res.status)
  const buf = await res.arrayBuffer()
  const m = /bytes\s+(\d+)-(\d+)\/(\d+)/i.exec(res.headers.get('content-range') || '')
  if (!m || !buf.byteLength) throw new Error('qfa-range-header')
  return { bytes: new Uint8Array(buf), start: Number(m[1]) }
}

function qfaEndOfDirectory(bytes) {
  for (let i = bytes.length - 22; i >= 0 && i > bytes.length - 22 - 65536; i--) {
    if (bytes[i] === 0x50 && bytes[i + 1] === 0x4b && bytes[i + 2] === 0x05 && bytes[i + 3] === 0x06) {
      return { count: qfaU16(bytes, i + 10), size: qfaU32(bytes, i + 12), offset: qfaU32(bytes, i + 16) }
    }
  }
  return null
}

function qfaDirectory(bytes, skip) {
  const pages = new Map()
  let at = skip
  while (at + 46 <= bytes.length && qfaU32(bytes, at) === 0x02014b50) {
    const method = qfaU16(bytes, at + 10)
    const csize = qfaU32(bytes, at + 20)
    const nlen = qfaU16(bytes, at + 28)
    const elen = qfaU16(bytes, at + 30)
    const clen = qfaU16(bytes, at + 32)
    const offset = qfaU32(bytes, at + 42)
    let name = ''
    for (let i = 0; i < nlen; i++) name += String.fromCharCode(bytes[at + 46 + i])
    const hit = /page(\d{3})\.png$/i.exec(name)
    if (hit) pages.set(Number(hit[1]), { offset, csize, method })
    at += 46 + nlen + elen + clen
  }
  return pages
}

// The archive's own listing, read once and kept for six hours. It is a directory of 604 members, not content.
export async function qfaIndex(w = qfaWidth(), signal) {
  const url = qfaZipUrl(w)
  const hit = qfaIndexCache.get(url)
  if (hit && Date.now() - hit.at < QFA_INDEX_TTL_MS) return hit.pages
  const tail = await qfaRange(url, null, 65536, signal)
  const eocd = qfaEndOfDirectory(tail.bytes)
  if (!eocd || !eocd.count) throw new Error('qfa-no-directory')
  let bytes = tail.bytes
  let start = tail.start
  if (eocd.offset < tail.start) {
    const dir = await qfaRange(url, eocd.offset, eocd.offset + eocd.size - 1, signal)
    bytes = dir.bytes
    start = dir.start
  }
  const pages = qfaDirectory(bytes, eocd.offset - start)
  if (!pages.size) throw new Error('qfa-empty-directory')
  qfaIndexCache.set(url, { at: Date.now(), pages })
  return pages
}

// One page, as the archive stores it: the local header to find where its bytes start, that byte range, inflate.
export async function qfaPageBlob(page, signal) {
  const w = qfaWidth()
  const pages = await qfaIndex(w, signal)
  const entry = pages.get(page)
  if (!entry) throw new Error('qfa-page-missing')
  const head = await qfaRange(qfaZipUrl(w), entry.offset, entry.offset + 29, signal)
  if (qfaU32(head.bytes, 0) !== 0x04034b50) throw new Error('qfa-bad-header')
  const nlen = qfaU16(head.bytes, 26)
  const elen = qfaU16(head.bytes, 28)
  const from = entry.offset + 30 + nlen + elen
  const body = await qfaRange(qfaZipUrl(w), from, from + entry.csize - 1, signal)
  let bytes = body.bytes
  if (entry.method === 8) {
    if (!hasDecompressionStream()) throw new Error('qfa-no-inflate')
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))
    bytes = new Uint8Array(await new Response(stream).arrayBuffer())
  } else if (entry.method !== 0) {
    throw new Error('qfa-method-' + entry.method)
  }
  // Every PNG starts with the same eight bytes. Anything else is a truncated range or an error page, and a page
  // that is not the page is worse than a page that is late.
  if (bytes.length < 3000 || bytes[0] !== 0x89 || bytes[1] !== 0x50 || bytes[2] !== 0x4e || bytes[3] !== 0x47) {
    throw new Error('qfa-not-png')
  }
  return new Blob([bytes], { type: 'image/png' })
}

export async function getCachedMushafBlobUrl(page) {
  if (typeof caches === 'undefined') return null
  try {
    const cache = await caches.open(MUSHAF_CACHE_NAME)
    const keyUrl = mushafCacheKeyUrl(page)
    const plainUrl = mushafSvgUrl(page)
    // The archive page first: it is what a current download stores.
    // A browser stores the page as the host's own PNG, keyed by the address the <img> asks for.
    const pngHit = await cache.match(qfaPngUrl(page))
    if (pngHit) return qfaPngUrl(page)
    const qfaHit = await cache.match(qfaCacheKeyUrl(page))
    if (qfaHit && qfaHit.ok) {
      const png = await qfaHit.blob()
      if (png && png.size > 3000) return URL.createObjectURL(png)
      await cache.delete(qfaCacheKeyUrl(page)).catch(() => {})
    }
    let res = await cache.match(keyUrl)
    if (!res || !res.ok) {
      res = await cache.match(plainUrl)
    }
    if (!res || !res.ok) return null
    const ct = (res.headers.get('content-type') || '').toLowerCase()
    if (ct.includes('image/png') || ct.includes('image/jpeg') || ct.includes('image/webp')) {
      // Raster entries written by older builds. Still readable, never written again.
      const legacyBlob = await res.blob()
      if (!legacyBlob || legacyBlob.size < 3000) {
        await cache.delete(keyUrl).catch(() => {})
        await cache.delete(plainUrl).catch(() => {})
        return null
      }
      return URL.createObjectURL(legacyBlob)
    }
    let rawTxt = ''
    if (ct.includes('gzip')) {
      if (!hasDecompressionStream()) {
        await cache.delete(keyUrl).catch(() => {})
        return null
      }
      try {
        rawTxt = await gunzipToText(await res.blob())
      } catch {
        await cache.delete(keyUrl).catch(() => {})
        await cache.delete(plainUrl).catch(() => {})
        return null
      }
    } else {
      rawTxt = await res.text()
    }
    // Validation runs on the inflated text, so a truncated member is caught here and dropped.
    if (!isValidMushafSvg(rawTxt)) {
      await cache.delete(keyUrl).catch(() => {})
      await cache.delete(plainUrl).catch(() => {})
      return null
    }
    const cropped = cropMushafSvg(rawTxt)
    const blob = new Blob([cropped], { type: MUSHAF_SVG_TYPE })
    if (blob.size < MIN_SVG_BYTES) {
      await cache.delete(keyUrl).catch(() => {})
      return null
    }
    return URL.createObjectURL(blob)
  } catch {
    return null
  }
}

// Cheap completeness check: no body read, no inflate. Used to skip finished pages in a download.
export async function isMushafPageCached(page) {
  if (typeof caches === 'undefined') return false
  try {
    const cache = await caches.open(MUSHAF_CACHE_NAME)
    // Only the archive's page counts. An SVG page from an older build is not what the reader shows now, so a
    // download run has to replace it rather than skip it.
    const hit = await cache.match(qfaCacheKeyUrl(page))
    if (hit && hit.ok) return true
    return !!(await cache.match(qfaPngUrl(page)))
  } catch {
    return false
  }
}

export async function fetchAndCacheMushafPage(page, signal) {
  const url = mushafSvgUrl(page)
  const keyUrl = mushafCacheKeyUrl(page)
  const cached = await getCachedMushafBlobUrl(page)
  if (cached) return { ok: true, blobUrl: cached, fromCache: true, cachedStored: true, source: 'cache' }

  // The archive page first: it is the page the reference app shows and the one Ahmed asked for.
  let blob = null
  let source = 'qfa'
  let qfaErr = null
  try {
    blob = await qfaPageBlob(page, signal)
  } catch (e) {
    if (signal?.aborted) throw e
    qfaErr = e
  }

  // A browser cannot read the archive at all (no CORS header on the host), so the page comes from the address the
  // host serves it at: one PNG, the whole page, no cropping. The service worker keeps it for offline reading, and
  // the cache entry is the address itself, so a second open never touches the network.
  if (!blob && !nativeRange()) {
    try {
      const pngUrl = qfaPngUrl(page)
      const cache = typeof caches !== 'undefined' ? await caches.open(MUSHAF_CACHE_NAME) : null
      const hit = cache ? await cache.match(pngUrl) : null
      if (hit) {
        return { ok: true, blobUrl: pngUrl, fromCache: true, cachedStored: true, source: 'qfa-png', topSurah: surahForPage(page) }
      }
      const res = await fetch(pngUrl, { mode: 'no-cors', signal })
      if (res && (res.type === 'opaque' || res.ok)) {
        if (cache) await cache.put(pngUrl, res.clone()).catch(() => {})
        return { ok: true, blobUrl: pngUrl, fromCache: false, cachedStored: !!cache, source: 'qfa-png', topSurah: surahForPage(page) }
      }
    } catch (e) {
      if (signal?.aborted) throw e
    }
  }

  // The SVG mushaf stays as the fallback, and only as that: a host that refuses range requests, a flat link or
  // a changed archive must not leave the reader on a blank page.
  let text = ''
  if (!blob) {
    source = 'svg'
    let lastErr = null
    for (const u of [mushafSvgFallbackUrl(page), url]) {
      try {
        const res = await fetch(u, { signal })
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const t = await res.text()
        if (!isValidMushafSvg(t)) throw new Error('ملف الصفحة تالف أو غير مكتمل')
        text = t
        break
      } catch (e) {
        if (signal?.aborted) throw e
        lastErr = e
      }
    }
    if (!text) {
      throw qfaErr || lastErr || new Error('تعذر تحميل الصفحة')
    }
    blob = new Blob([cropMushafSvg(text)], { type: MUSHAF_SVG_TYPE })
  }

  let cachedStored = false
  let quotaExceeded = false
  let storeFormat = 'none'
  if (typeof caches !== 'undefined') {
    try {
      const cache = await caches.open(MUSHAF_CACHE_NAME)
      if (source === 'qfa') {
        // A PNG is already compressed; storing it as it arrived is the whole point.
        await cache.put(qfaCacheKeyUrl(page), new Response(blob, { status: 200, headers: { 'Content-Type': 'image/png' } }))
        storeFormat = 'png'
        // The older SVG copy of this page is dead weight once the archive's own page is stored.
        await cache.delete(keyUrl).catch(() => {})
        await cache.delete(url).catch(() => {})
      } else {
        const packed = await gzipSvgBlob(blob)
        if (packed) {
          await cache.put(keyUrl, new Response(packed, { status: 200, headers: { 'Content-Type': MUSHAF_GZIP_TYPE } }))
          storeFormat = 'gzip'
        } else {
          await cache.put(keyUrl, new Response(blob, { status: 200, headers: { 'Content-Type': MUSHAF_SVG_TYPE } }))
          storeFormat = 'svg'
        }
      }
      cachedStored = true
    } catch (e) {
      if (e?.name === 'QuotaExceededError' || /quota/i.test(String(e?.message || ''))) {
        quotaExceeded = true
      }
    }
  }
  return { ok: true, blobUrl: URL.createObjectURL(blob), fromCache: false, cachedStored, quotaExceeded, storeFormat, source, topSurah: source === 'qfa' ? surahForPage(page) : (firstSurahInSvg(text) || surahForPage(page)) }
}

// Downloads a page range. Pages already in the cache are skipped by a key lookup instead of being
// read and inflated, so re-running after an interruption continues instead of re-walking page 1,
// and a page that fails is retried before it is counted as a gap.
export async function downloadMushafRange(startPage, endPage, onProgress, signal, options = {}) {
  const from = Math.max(1, Math.min(604, Number(startPage) || 1))
  const to = Math.max(from, Math.min(604, Number(endPage) || from))
  const total = to - from + 1
  const attempts = Math.max(1, Math.min(3, Number(options.attempts) || 2))
  const yieldEvery = Math.max(0, Number(options.yieldEvery) || 8)
  let done = 0
  let failed = 0
  let skipped = 0
  let quotaStopped = false

  for (let p = from; p <= to; p++) {
    if (signal?.aborted) break
    // The caller can stop the run between pages, e.g. when the link is no longer Wi-Fi.
    if (options.shouldContinue && !options.shouldContinue(p)) break
    if (await isMushafPageCached(p)) {
      skipped++
      done++
      onProgress?.({ done, total, current: p, failed, skipped, quotaStopped })
      continue
    }
    let stored = false
    for (let attempt = 1; attempt <= attempts && !stored; attempt++) {
      if (signal?.aborted) break
      try {
        const r = await fetchAndCacheMushafPage(p, signal)
        if (r?.blobUrl) URL.revokeObjectURL(r.blobUrl)
        if (r?.quotaExceeded) {
          quotaStopped = true
          break
        }
        stored = true
      } catch {
        if (signal?.aborted) break
        if (attempt === attempts) failed++
        else await new Promise(resolve => setTimeout(resolve, 400 * attempt))
      }
    }
    if (quotaStopped) {
      onProgress?.({ done: done + 1, total, current: p, failed, skipped, quotaStopped: true })
      break
    }
    done++
    onProgress?.({ done, total, current: p, failed, skipped, quotaStopped })
    if (yieldEvery && done % yieldEvery === 0) await new Promise(resolve => setTimeout(resolve, 16))
  }
  return { done, total, failed, skipped, quotaStopped }
}

// Counts stored pages from the cache keys only. Reading 604 bodies on screen open is what made the
// old counter expensive; a corrupt page is still caught and deleted the next time it is read.
export async function countCachedMushafPages() {
  if (typeof caches === 'undefined') return 0
  try {
    const cache = await caches.open(MUSHAF_CACHE_NAME)
    const keys = await cache.keys()
    if (!keys.length) return 0
    const pages = new Set()
    for (const req of keys) {
      const u = String(req && req.url ? req.url : req)
      // Only the archive pages are the offline set now; older SVG entries are replaced page by page.
      if (!isQfaCacheKey(u)) continue
      const png = /page(\d{3})\.png/i.exec(u)
      if (png) pages.add(png[1])
    }
    return Math.min(604, pages.size)
  } catch {
    return 0
  }
}

// Pages stored as plain SVG text by builds before compressed storage are re-packed in place:
// no network, no re-download, and the store shrinks from ~397 MB to ~79 MB.
export async function recompressLegacyMushafPages(onProgress) {
  if (typeof caches === 'undefined' || !hasCompressionStream() || !hasDecompressionStream()) return { converted: 0 }
  try {
    const cache = await caches.open(MUSHAF_CACHE_NAME)
    const keys = await cache.keys()
    let converted = 0
    for (const req of keys) {
      const res = await cache.match(req)
      if (!res || !res.ok) continue
      const ct = (res.headers.get('content-type') || '').toLowerCase()
      if (ct.includes('gzip') || !ct.includes('svg')) continue
      const txt = await res.text()
      if (!isValidMushafSvg(txt)) continue
      const packed = await gzipSvgBlob(new Blob([txt], { type: MUSHAF_SVG_TYPE }))
      if (!packed) continue
      const put = await cache.put(req, new Response(packed, { status: 200, headers: { 'Content-Type': MUSHAF_GZIP_TYPE } })).then(() => true).catch(() => false)
      if (!put) continue
      converted++
      onProgress?.(converted)
      if (converted % 10 === 0) await new Promise(resolve => setTimeout(resolve, 16))
    }
    return { converted }
  } catch {
    return { converted: 0 }
  }
}

export async function getMushafCacheStatus() {
  const cachedPages = await countCachedMushafPages()
  return {
    cacheName: MUSHAF_CACHE_NAME,
    cdnRef: MUSHAF_CDN_REF,
    storeFormat: mushafStoreFormat(),
    cachedPages,
    totalPages: 604,
    complete: cachedPages >= 604
  }
}

export async function clearMushafCache() {
  if (typeof caches === 'undefined') return false
  return caches.delete(MUSHAF_CACHE_NAME)
}


export function mushafDirectImageCandidates() {
  // There is no URL a page image can be painted from any more. The archive's page is a byte range plus an
  // inflate, so the reader shows the cached blob and a spinner until it exists; pointing an <img> at the SVG
  // meanwhile would paint the old mushaf first and swap it, which is exactly the flicker this replaces.
  return []
}
