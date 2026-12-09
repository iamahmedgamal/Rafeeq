// A stand-in for files.quran.app/hafs/madani/zips/images_<w>.zip: a real zip, built here, with one stored
// (uncompressed) member per page, plus a fetch that answers byte ranges the way the CDN does. The reader's
// archive code is the thing under test, so the fixture has to be a real archive rather than a mock of one.
import { Buffer } from 'node:buffer'

const u16 = n => { const b = Buffer.alloc(2); b.writeUInt16LE(n); return b }
const u32 = n => { const b = Buffer.alloc(4); b.writeUInt32LE(n >>> 0); return b }

// Every member is a PNG signature followed by filler, comfortably over the 3 KB floor the reader enforces.
function fakePng(page) {
  const head = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  const body = Buffer.alloc(4200)
  for (let i = 0; i < body.length; i++) body[i] = (page * 31 + i) % 251
  return Buffer.concat([head, body])
}

export function buildQfaZip(pages, width = 1280) {
  const locals = []
  const central = []
  let offset = 0
  for (const page of pages) {
    const name = Buffer.from(`width_${width}/page${String(page).padStart(3, '0')}.png`, 'latin1')
    const data = fakePng(page)
    const local = Buffer.concat([
      u32(0x04034b50), u16(20), u16(0), u16(0), u16(0), u16(0), u32(0), u32(data.length), u32(data.length),
      u16(name.length), u16(0), name, data
    ])
    central.push(Buffer.concat([
      u32(0x02014b50), u16(20), u16(20), u16(0), u16(0), u16(0), u16(0), u32(0), u32(data.length), u32(data.length),
      u16(name.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(offset), name
    ]))
    locals.push(local)
    offset += local.length
  }
  const directory = Buffer.concat(central)
  const end = Buffer.concat([
    u32(0x06054b50), u16(0), u16(0), u16(pages.length), u16(pages.length),
    u32(directory.length), u32(offset), u16(0)
  ])
  return Buffer.concat([...locals, directory, end])
}

// Range-honouring fetch for one archive. Records every request so a test can see what was actually read.
export function zipFetch(zip, calls = []) {
  return async (url, init = {}) => {
    const range = String(init?.headers?.Range || init?.headers?.range || '')
    calls.push({ url: String(url), range })
    const total = zip.length
    const m = /^bytes=(\d*)-(\d*)$/.exec(range)
    if (!m) return new Response(zip, { status: 200, headers: { 'content-type': 'application/zip' } })
    let start, end
    if (m[1] === '') { end = total - 1; start = Math.max(0, total - Number(m[2])) } else { start = Number(m[1]); end = m[2] === '' ? total - 1 : Math.min(total - 1, Number(m[2])) }
    const slice = zip.subarray(start, end + 1)
    return new Response(slice, {
      status: 206,
      headers: { 'content-type': 'application/zip', 'content-range': `bytes ${start}-${end}/${total}`, 'content-length': String(slice.length) }
    })
  }
}
