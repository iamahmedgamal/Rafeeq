import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { QRCodeWriter, BarcodeFormat } from '@zxing/library'
import { onRequest } from '../functions/_middleware.js'
import { tours, tourFor, tourMeta, tourPath, deviceKind } from '../src/site/featureTours.js'
import { PLAY_LISTING_URL } from '../src/utils/playListing.js'

const read = path => readFileSync(new URL('../'+path,import.meta.url),'utf8')
const origin = 'https://rafeeq-eg.pages.dev'
const index = read('index.html').replaceAll('%SITE_ORIGIN%',origin)
const visit = (path,method='GET') => onRequest({
  request: new Request(origin+path,{method}),
  next: async()=>new Response('pass'),
  env: { ASSETS: { fetch: async url => new Response(url.pathname==='/index.html' ? index : 'missing', {
    headers: { 'content-type':'text/html; charset=utf-8', etag:'shell' },
  }) } },
})

test('all six public tours have reciprocal language links, page titles and a working shell', async()=>{
  const map = read('public/sitemap.xml')
  assert.equal(tours.length,6)
  for (const tour of tours) for (const lang of ['ar','en']) {
    const path = tourPath(tour,lang)
    assert.equal(tourFor(path+'/'),tour)
    const response = await visit(path+'?ref=sample')
    assert.equal(response.status,200)
    assert.equal(response.headers.get('etag'),null)
    const html = await response.text()
    const {title,description} = tourMeta(tour,lang)
    const escape = s=>s.replaceAll('&','&amp;')
    assert.ok(html.includes('<title>'+escape(title)+'</title>'),path)
    assert.ok(html.includes('content="'+escape(description)+'"'),path)
    assert.ok(html.includes('rel="canonical" href="'+origin+path+'"'),path)
    assert.ok(html.includes('property="og:url" content="'+origin+path+'"'),path)
    assert.ok(html.includes('name="twitter:title" content="'+escape(title)+'"'),path)
    assert.ok(html.includes('lang="'+lang+'" dir="'+(lang==='en'?'ltr':'rtl')+'"'),path)
    assert.ok(html.includes(PLAY_LISTING_URL))
    assert.ok(map.includes('<loc>'+origin+path+'</loc>'))
    for (const alternate of ['ar','en','x-default']) {
      assert.ok(html.includes('hreflang="'+alternate+'" href="'+origin+tourPath(tour,alternate)+'"'),path)
    }
  }
})

test('marketing links never make the app catalog public or capture unrelated paths', async()=>{
  for(const path of ['/trains/details','/en/metro/1','/products/abc','/en/expenses-old','/toString']) {
    assert.equal(tourFor(path),null)
    assert.equal((await visit(path)).status,404)
  }
  assert.equal((await visit('/transit/train')).status,301)
  assert.equal(await (await visit('/metro','POST')).text(),'pass')
  const preview=read('src/site/TourPreview.jsx')
  assert.doesNotMatch(preview,/fetch\(|XMLHttpRequest|storage\.|localStorage|sessionStorage|firebase|\.\.\/data|mediaDevices/)
  assert.ok(preview.includes(read('docs/play-store/whatsnew-ar.txt').trim()))
  assert.ok(preview.includes(read('docs/play-store/whatsnew-en.txt').trim()))
})

test('sample picks the right device without requesting data from the visitor', ()=>{
  assert.equal(deviceKind('Android 13'),'android')
  assert.equal(deviceKind('iPhone OS'),'ios')
  assert.equal(deviceKind('Macintosh',5),'ios')
  assert.equal(deviceKind('Macintosh',0),'desktop')
  assert.equal(deviceKind(),'desktop')
})

test('the static QR is exactly the official Play link, including the quiet border', ()=>{
  const qr = new QRCodeWriter().encode(PLAY_LISTING_URL, BarcodeFormat.QR_CODE, 0, 0, new Map())
  const svg = read('public/rafeeq-play-qr.svg')
  assert.ok(svg.includes('viewBox="0 0 '+qr.getWidth()+' '+qr.getHeight()+'"'))
  const pixels = new Set()
  for (const [,x,y,w,end] of svg.matchAll(/M(\d+) (\d+)h(\d+)v1H(\d+)Z/g)) {
    assert.equal(x,end)
    for(let i=0;i<Number(w);i++) pixels.add((Number(x)+i)+','+y)
  }
  for(let y=0;y<qr.getHeight();y++) for(let x=0;x<qr.getWidth();x++) {
    assert.equal(pixels.has(x+','+y),qr.get(x,y))
  }
})
