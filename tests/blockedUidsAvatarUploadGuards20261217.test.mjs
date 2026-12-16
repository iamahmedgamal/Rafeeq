import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const read = p => fs.readFileSync(p, 'utf8')

function extractFunction(src, name) {
  const start = src.indexOf(`function ${name}(`)
  assert.notEqual(start, -1, `${name} exists`)
  let depth = 0
  for (let i = src.indexOf('{', start); i < src.length; i++) {
    if (src[i] === '{') depth++
    if (src[i] === '}' && --depth === 0) return src.slice(start, i + 1)
  }
  throw new Error(`${name} is not closed`)
}

test('blockedUids from localStorage is shape-guarded and string-sanitised', () => {
  const src = read('src/components/Community.jsx')
  assert.match(src, /sanitizeBlockedUids\(JSON\.parse\(localStorage\.getItem\('rfq_blocked_uids'\)/)
  const sanitize = Function(`${extractFunction(src, 'sanitizeBlockedUids')}; return sanitizeBlockedUids`)()
  assert.deepEqual(sanitize('uid-1'), [])
  assert.deepEqual(sanitize({ uid: 'uid-1' }), [])
  assert.deepEqual(
    sanitize([' uid-1 ', 'uid-1', '', '   ', 42, null, { uid: 'uid-2' }, 'x'.repeat(129), 'uid-2']),
    ['uid-1', 'uid-2'],
  )
  assert.equal(sanitize(Array.from({ length: 1005 }, (_, i) => `uid-${i}`)).length, 1000)
})

test('dashboard avatar upload is capped by size, type and header dimensions before decode', () => {
  const src = read('src/Admin.jsx')
  assert.match(src, /AVATAR_UPLOAD_MAX_BYTES=10\*1048576/)
  assert.match(src, /AVATAR_UPLOAD_TYPES=\['image\/jpeg','image\/png','image\/webp'\]/)
  assert.match(src, /AVATAR_UPLOAD_MAX_EDGE=8192/)
  assert.match(src, /AVATAR_UPLOAD_MAX_PIXELS=16777216/)
  assert.match(src, /file\.slice\(0,AVATAR_HEADER_BYTES\)\.arrayBuffer\(\)/)
  assert.ok(src.indexOf('await avatarUploadRefusal(file)') < src.indexOf('await createImageBitmap(file)'))
  assert.doesNotMatch(src, /accept="image\/\*"/)
  assert.equal((src.match(/accept="image\/jpeg,image\/png,image\/webp"/g) || []).length, 2)
  assert.match(src, /onChange=\{e=>addCustomAvatar\(e,true\)\}/)

  const dims = Function(`${extractFunction(src, 'avatarImageDimensions')}; return avatarImageDimensions`)()
  const png = new Uint8Array(24)
  png.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0)
  png.set([0x49, 0x48, 0x44, 0x52], 12)
  new DataView(png.buffer).setUint32(16, 640)
  new DataView(png.buffer).setUint32(20, 480)
  assert.deepEqual(dims(png, 'image/png'), { width: 640, height: 480 })
  assert.equal(dims(new Uint8Array([1, 2, 3]), 'image/png'), null)

  const webp = new Uint8Array(30)
  webp.set([...'RIFF'].map(c => c.charCodeAt(0)), 0)
  webp.set([...'WEBPVP8X'].map(c => c.charCodeAt(0)), 8)
  webp.set([0xff, 0x03, 0x00], 24) // width-1 = 1023
  webp.set([0xff, 0x01, 0x00], 27) // height-1 = 511
  assert.deepEqual(dims(webp, 'image/webp'), { width: 1024, height: 512 })
})
