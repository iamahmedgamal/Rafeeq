// 22 Dec 2026: the school directory pages carry a share card (og:image at 1200x630, twitter:card summary_large_image),
// and the four informational pages a person actually sends to someone - install, delete-account, privacy, terms - carried
// none, in either language. A link to the privacy policy pasted into WhatsApp or Slack previewed as a bare URL.
//
// What this pins: every one of those pages carries the full set, the og:url agrees with the page's own canonical (so a
// copied block cannot point the card at another page), the og:title agrees with the page's title, and the image the
// cards name is the image on disk at the size the tags claim. The size is read from the JPEG header here rather than
// trusted from the tag: a tag that says 1200x630 over a 800x400 file is the same defect as a wrong number anywhere else.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const PAGES = [
  { path: 'public/install.html', locale: 'ar_EG' },
  { path: 'public/delete-account.html', locale: 'ar_EG' },
  { path: 'public/privacy.html', locale: 'ar_EG' },
  { path: 'public/terms.html', locale: 'ar_EG' },
  { path: 'public/en/install.html', locale: 'en_US' },
  { path: 'public/en/delete-account.html', locale: 'en_US' },
  { path: 'public/en/privacy.html', locale: 'en_US' },
  { path: 'public/en/terms.html', locale: 'en_US' },
]

const OG_IMAGE = 'https://rafeeq-eg.pages.dev/og.jpg'

// A JPEG's frame header carries the real pixel size: SOF0/SOF1/SOF2 hold height then width as 16-bit big-endian.
function jpegSize(bytes) {
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) throw new Error('not a JPEG')
  let i = 2
  while (i < bytes.length - 9) {
    if (bytes[i] !== 0xff) { i += 1; continue }
    const marker = bytes[i + 1]
    if (marker >= 0xc0 && marker <= 0xc3) {
      return { height: bytes.readUInt16BE(i + 5), width: bytes.readUInt16BE(i + 7) }
    }
    const length = bytes.readUInt16BE(i + 2)
    i += 2 + length
  }
  throw new Error('no frame header')
}

const metaContent = (html, pattern) => {
  const match = html.match(pattern)
  return match ? match[1] : null
}

for (const page of PAGES) {
  test(`${page.path} carries a share card that describes this page`, () => {
    const html = fs.readFileSync(page.path, 'utf8')
    const canonical = metaContent(html, /<link rel="canonical" href="([^"]+)"/)
    const title = metaContent(html, /<title>([^<]*)<\/title>/)
    const description = metaContent(html, /<meta name="description" content="([^"]*)"/)
    assert.ok(canonical, 'the page has no canonical, so there is nothing for og:url to agree with')

    assert.equal(metaContent(html, /<meta property="og:title" content="([^"]*)"/), title, 'og:title is not the page title')
    assert.equal(metaContent(html, /<meta property="og:description" content="([^"]*)"/), description, 'og:description is not the page description')
    assert.equal(metaContent(html, /<meta property="og:url" content="([^"]*)"/), canonical, 'og:url is not this page canonical')
    assert.equal(metaContent(html, /<meta property="og:type" content="([^"]*)"/), 'website')
    assert.equal(metaContent(html, /<meta property="og:locale" content="([^"]*)"/), page.locale)
    assert.equal(metaContent(html, /<meta property="og:image" content="([^"]*)"/), OG_IMAGE)
    assert.equal(metaContent(html, /<meta property="og:image:width" content="([^"]*)"/), '1200')
    assert.equal(metaContent(html, /<meta property="og:image:height" content="([^"]*)"/), '630')
    assert.equal(metaContent(html, /<meta name="twitter:card" content="([^"]*)"/), 'summary_large_image')
    assert.equal(metaContent(html, /<meta name="twitter:image" content="([^"]*)"/), OG_IMAGE)
  })
}

test('the share card image is the size the tags claim', () => {
  const bytes = fs.readFileSync('public/og.jpg')
  const size = jpegSize(bytes)
  assert.equal(size.width, 1200)
  assert.equal(size.height, 630)
})

test('the school directory pages name the same share card', () => {
  const dir = 'public/schools'
  const pages = fs.readdirSync(dir).filter(name => fs.existsSync(`${dir}/${name}/index.html`))
  assert.ok(pages.length > 0, 'no school pages found')
  for (const name of pages) {
    const html = fs.readFileSync(`${dir}/${name}/index.html`, 'utf8')
    assert.ok(html.includes(`<meta property="og:image" content="${OG_IMAGE}">`), `${name} names another share card`)
    assert.ok(html.includes('<meta name="twitter:card" content="summary_large_image">'), `${name} has no twitter card`)
  }
})
