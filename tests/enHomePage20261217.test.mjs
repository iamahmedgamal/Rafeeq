// 17 Dec (Muse's call, passed through Ahmed): /en is a small English home page, not a redirect to /en/about/.
// Measured before this: /en answered 404 with the Arabic 404 page, so a shared English link landed on Arabic
// chrome. This test pins the page's own head, the doors it must offer, and the middleware gate that serves it.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const html = fs.existsSync('public/en/index.html') ? fs.readFileSync('public/en/index.html', 'utf8') : ''
const mw = fs.readFileSync('functions/_middleware.js', 'utf8')

test('/en is a real English page with an English head', () => {
  assert.ok(html, 'public/en/index.html is missing: /en has nothing to serve')
  assert.match(html, /<html lang="en" dir="ltr">/)
  const head = html.slice(0, html.indexOf('</head>'))
  // The head a crawler or a share card reads must carry no Arabic: that was the whole complaint.
  const arabic = /[\u0600-\u06FF]/
  for (const tag of ['<title>', '<meta name="description"', '<meta property="og:title"', '<meta property="og:description"']) {
    const at = head.indexOf(tag)
    assert.ok(at > -1, 'missing in head: ' + tag)
    const chunk = head.slice(at, head.indexOf('>', at) + 1)
    assert.ok(!arabic.test(chunk), 'Arabic inside ' + tag + ': ' + chunk)
  }
  assert.match(head, /<meta property="og:locale" content="en_US">/)
  assert.match(head, /<meta name="twitter:card" content="summary_large_image">/)
  assert.match(head, /<link rel="canonical" href="https:\/\/[^"]+\/en\/">/)
})

test('/en offers the three doors that exist in English', () => {
  const body = html.slice(html.indexOf('<body'))
  // 18 Dec: the English home's doors are the pages that exist in English. /en/schools is a
  // redirect to the install page (Muse's decision), so linking it would offer a door that
  // bounces the reader, and the install link is written without the trailing slash.
  for (const href of ['/en/about/', '/en/help/', '/en/support/', '/en/install']) {
    assert.ok(body.includes('href="' + href + '"'), 'no link to ' + href + ' on /en')
  }
  assert.match(body, /<h1>Rafeeq<\/h1>/)
})

test('/en and /en/ both pass the Pages gate instead of falling to the 404 page', () => {
  const listed = new Set([...mw.matchAll(/^\s*"([^"]+)",$/gm)].map(m => m[1]))
  assert.ok(listed.has('/en'), '/en is not in PAGE_ROUTES, so the middleware answers it with the 404 page')
  // /en/ only works because the handler strips the trailing slash before the gate; if that line goes, /en/ 404s.
  assert.match(mw, /p\.endsWith\("\/"\)\s*\?\s*p\.slice\(0, -1\)\s*:\s*p/)
})

// 18 Dec: the English landing carried ar/en/x-default alternates only because Muse wrote them in by
// hand, and every `npm run seo` wiped them — check:generated then failed on CI with "stale en/index.html".
// The pair belongs in the generator. This test holds both halves: the file carries them, and the
// generator still declares the pair, so a regeneration cannot silently drop them again.
test('/en and the Arabic home declare each other as alternates, from the generator', () => {
  assert.match(html, /hreflang="ar" href="https:\/\/rafeeq-eg\.pages\.dev\/"/, 'the Arabic home alternate is missing on /en')
  assert.match(html, /hreflang="en" href="https:\/\/rafeeq-eg\.pages\.dev\/en\/"/, 'the English alternate is missing on /en')
  assert.match(html, /hreflang="x-default" href="https:\/\/rafeeq-eg\.pages\.dev\/"/, 'x-default is missing on /en')
  const gen = fs.readFileSync('scripts/gen-seo.mjs', 'utf8')
  assert.match(gen, /'\/': '\/en\/'/, 'the home pair is not declared in LANG_PAIRS, so regeneration wipes the alternates')
})
